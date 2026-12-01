import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";
import {
  SERVICE_WORKER_URL,
  registerServiceWorker,
  requestServiceWorkerUpdate,
  watchServiceWorkerUpdates,
} from "./serviceWorker";

type Listener = () => void;

interface FakeRegistration {
  waiting: unknown;
  installing: FakeWorker | null;
  addEventListener: (type: string, listener: Listener) => void;
  emit: (type: string) => void;
  update: () => Promise<void>;
}

interface FakeWorker {
  state: string;
  addEventListener: (type: string, listener: Listener) => void;
  setState: (state: string) => void;
}

function fakeWorker(state = "installing"): FakeWorker {
  const listeners: Listener[] = [];
  const worker: FakeWorker = {
    state,
    addEventListener: (_type, listener) => listeners.push(listener),
    setState: (next) => {
      worker.state = next;
      for (const listener of listeners) listener();
    },
  };
  return worker;
}

function fakeRegistration(): FakeRegistration {
  const listeners = new Map<string, Listener[]>();
  return {
    waiting: null,
    installing: null,
    addEventListener: (type, listener) => {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
    emit: (type) => {
      for (const listener of listeners.get(type) ?? []) listener();
    },
    update: async () => {},
  };
}

function stubServiceWorker(container: unknown): void {
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: container,
  });
}

const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

afterEach(() => {
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: undefined,
  });
});

describe("registerServiceWorker", () => {
  test("does nothing when disabled or unsupported", () => {
    const register = mock(async () => {});
    stubServiceWorker({ register });

    registerServiceWorker({ enabled: false });
    expect(register).not.toHaveBeenCalled();

    stubServiceWorker(undefined);
    registerServiceWorker();
    expect(register).not.toHaveBeenCalled();
  });

  test("registers the app-root worker right away when the page is ready", () => {
    const register = mock(async () => {});
    stubServiceWorker({ register });

    registerServiceWorker();

    expect(register).toHaveBeenCalledWith(SERVICE_WORKER_URL);
  });

  test("waits for the load event on a document that is still loading", () => {
    const register = mock(async () => {});
    stubServiceWorker({ register });
    const original = Object.getOwnPropertyDescriptor(document, "readyState");
    Object.defineProperty(document, "readyState", {
      configurable: true,
      value: "loading",
    });

    try {
      registerServiceWorker({ url: "/custom-sw.js" });
      expect(register).not.toHaveBeenCalled();

      window.dispatchEvent(new Event("load"));

      expect(register).toHaveBeenCalledWith("/custom-sw.js");
    } finally {
      if (original) Object.defineProperty(document, "readyState", original);
    }
  });
});

describe("requestServiceWorkerUpdate", () => {
  test("asks the registration to refetch the worker script", async () => {
    const registration = fakeRegistration();
    const update = spyOn(registration, "update");
    stubServiceWorker({ getRegistration: async () => registration });

    requestServiceWorkerUpdate();
    await flush();

    expect(update).toHaveBeenCalledTimes(1);
  });

  test("is a no-op without a worker container", () => {
    stubServiceWorker(undefined);
    expect(() => requestServiceWorkerUpdate()).not.toThrow();
  });
});

describe("watchServiceWorkerUpdates", () => {
  test("reports a waiting worker immediately", async () => {
    const registration = fakeRegistration();
    registration.waiting = fakeWorker("installed");
    stubServiceWorker({
      controller: {},
      getRegistration: async () => registration,
    });
    const onUpdateReady = mock(() => undefined);

    watchServiceWorkerUpdates(onUpdateReady);
    await flush();

    expect(onUpdateReady).toHaveBeenCalledTimes(1);
  });

  test("reports an installing worker that reaches installed", async () => {
    const registration = fakeRegistration();
    const worker = fakeWorker();
    registration.installing = worker;
    stubServiceWorker({
      controller: {},
      getRegistration: async () => registration,
    });
    const onUpdateReady = mock(() => undefined);

    watchServiceWorkerUpdates(onUpdateReady);
    await flush();
    registration.emit("updatefound");
    worker.setState("installed");

    expect(onUpdateReady).toHaveBeenCalledTimes(1);
  });

  test("ignores the initial registration without an active controller", async () => {
    const registration = fakeRegistration();
    const worker = fakeWorker();
    registration.installing = worker;
    stubServiceWorker({
      controller: null,
      getRegistration: async () => registration,
    });
    const onUpdateReady = mock(() => undefined);

    watchServiceWorkerUpdates(onUpdateReady);
    await flush();
    registration.emit("updatefound");
    worker.setState("installed");

    expect(onUpdateReady).not.toHaveBeenCalled();
  });

  test("stops reporting after cleanup", async () => {
    const registration = fakeRegistration();
    registration.waiting = fakeWorker("installed");
    stubServiceWorker({
      controller: {},
      getRegistration: async () => registration,
    });
    const onUpdateReady = mock(() => undefined);

    const stop = watchServiceWorkerUpdates(onUpdateReady);
    stop();
    await flush();

    expect(onUpdateReady).not.toHaveBeenCalled();
  });

  test("returns a no-op cleanup without a worker container", () => {
    stubServiceWorker(undefined);
    expect(() => watchServiceWorkerUpdates(() => {})()).not.toThrow();
  });
});
