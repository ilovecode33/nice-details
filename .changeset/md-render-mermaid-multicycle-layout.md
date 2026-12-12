---
"@ilovecode33/md-render": patch
---

Fix Mermaid flowchart layout exploding on graphs with multiple back-edges (e.g. the cycle-work chart
measured roughly 465×11023). Rank assignment now condenses strongly connected components and layers
inside each component over forward DFS edges only, so cyclic charts stay within the size of their
acyclic equivalent instead of diverging under longest-path relaxation.
