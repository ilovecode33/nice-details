# 組件庫路線圖

本頁將 `@ilovecode33/ui` 所有組件依優先級與成熟度劃分為 **T0**、**T1** 與 **T2**
三個層級，清楚呈現目前已經穩定的能力與下一階段的完善方向。點擊任意組件名稱即可直接前往即時 API
參考頁。

## 層級總覽

| 層級   | 定位                                           | 目前狀態                                   |
| ------ | ---------------------------------------------- | ------------------------------------------ |
| **T0** | 核心版面、輸入表單、選擇、導覽、覆層與外觀主題 | 已在多個應用穩定使用，聚焦高頻互動細節打磨 |
| **T1** | 進階互動、情境彈層、狀態指示與材質表面         | 基礎功能可用，持續擴充變體與互動完整度     |
| **T2** | 媒體展示模組與下一階段全新規劃組件             | 進階深化與未來版本規劃中                   |

## T0 — 核心基礎組件

每個應用每日都會依賴的核心積木。大部分 T0 組件已可穩定上線，剩餘項目聚焦在補齊最高頻的使用體驗。前往
[T0 組件即時展示 →](/roadmap/t0) 直接互動體驗目前可展示的 T0 組件。

### 目前已完善

- **基礎與外觀主題**：[UIFoundation](/reference/UIFoundation)、[ThemeProvider](/reference/ThemeProvider)、[AccentProvider](/reference/AccentProvider)、[ThemeSwitcher](/reference/ThemeSwitcher)、[AccentSwitcher](/reference/AccentSwitcher)、[PersonalizedAccentSheet](/reference/PersonalizedAccentSheet)
- **版面與動作**：[Button](/reference/Button)、[Card](/reference/Card)、[Stack](/reference/Stack)、[Row](/reference/Row)、[Divider](/reference/Divider)
- **表單與選擇**：[Field](/reference/Field)、[FormField](/reference/FormField)、[SearchBar](/reference/SearchBar)、[Segmented](/reference/Segmented)、[Switch](/reference/Switch)、[Checkbox](/reference/Checkbox)、[RadioGroup](/reference/RadioGroup)
- **導覽與回饋**：[DockNavigation](/reference/DockNavigation)、[Breadcrumb](/reference/Breadcrumb)、[Disclosure](/reference/Disclosure)、[AlertDialog](/reference/AlertDialog)、[Banner](/reference/Banner)、[Badge](/reference/Badge)、[ProgressBar](/reference/ProgressBar)、[EmptyState](/reference/EmptyState)

### 下一階段 T0 打磨重點

| 組件                                                                 | 目前狀態                                 | 規劃完善方向                                             |
| -------------------------------------------------------------------- | ---------------------------------------- | -------------------------------------------------------- |
| [Sheet](/reference/Sheet)                                            | 穩定；支援拖曳關閉與行動端收起動畫       | 補齊桌面端進出動畫、巢狀面板焦點回復、底部固定操作列插槽 |
| [Select](/reference/Select)                                          | 穩定；支援拖曳展開與鍵盤操作             | 補齊鍵盤前綴搜尋、選項分組標頭（optgroup）與多選模式     |
| [DatePicker](/reference/DatePicker)                                  | 自訂月曆彈層（桌面）與底部抽屜（行動端） | 快捷區間預設、`DateRangePicker` 與 `TimePicker`          |
| [NumberField](/reference/NumberField)                                | 左右加減按鈕＋中間直接輸入數字           | 前後綴單位標籤、語系千分位格式化與邊界值提示             |
| [TextInput](/reference/TextInput) 與 [TextArea](/reference/TextArea) | 穩定基礎輸入框                           | 字數計數器、密碼顯示切換、`TextArea` 隨內容自動增高      |
| [Toast](/reference/Toast)                                            | 單筆提示訊息，支援復原動作               | 多筆堆疊佇列管理與滑動關閉手勢                           |

## T1 — 進階互動與視覺表面

提升日常操作流暢度與表現力的進階組件，持續強化變體、邊界定位與細膩手感。

| 組件                                                                                                                                                   | 目前狀態                               | 規劃完善方向                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- | ------------------------------------------------------- |
| [Popover](/reference/Popover)                                                                                                                          | 點擊觸發的錨點彈層                     | 視窗邊界自動翻轉定位、指向箭頭、衍生 `Tooltip` 提示變體 |
| [ActionSheet](/reference/ActionSheet) 🧪                                                                                                               | 實驗性；動作清單，支援破壞性項目樣式   | 分組區塊、項目圖示與長清單捲動容器                      |
| [NavBar](/reference/NavBar) 🧪                                                                                                                         | 實驗性；靜態頂部導覽列與返回／右側插槽 | 隨捲動收合標題過渡動畫、麵包屑與次要動作列支援          |
| [TabBar](/reference/TabBar) 🧪                                                                                                                         | 實驗性；基礎分頁列，尚未在實際應用落地 | 選中指示過渡動畫、徽章對齊與溢出捲動支援                |
| [List](/reference/List) 🧪 與 [ListRow](/reference/ListRow) 🧪                                                                                         | 實驗性；基礎清單列，尚未在實際應用落地 | 滑動操作列、吸頂分組標頭與多選模式                      |
| [SliderRow](/reference/SliderRow)                                                                                                                      | 單一數值滑桿控制                       | 雙滑塊區間選擇與刻度標記                                |
| [Chip](/reference/Chip) 🧪                                                                                                                             | 實驗性；可切換選取狀態的標籤           | 可移除按鈕（`onRemove`）與前置頭像／圖示插槽            |
| [Watermark](/reference/Watermark) 🧪                                                                                                                   | 實驗性；斜向重複文字浮水印與角落徽章   | 自訂旋轉角度、多欄平鋪密度與圖片／標誌浮水印模式        |
| [Stat](/reference/Stat) 🧪 與 [StatusStat](/reference/StatusStat) 🧪                                                                                   | 實驗性；數據指標與狀態統計             | 增減趨勢箭頭與精簡橫向排版變體                          |
| [ActivityIndicator](/reference/ActivityIndicator) 🧪 與 [Skeleton](/reference/Skeleton) 🧪                                                             | 實驗性；載入動畫與區塊骨架屏           | 可定值環形進度與卡片／清單預設骨架樣板                  |
| [GlassSurface](/reference/GlassSurface)、[FloatingBar](/reference/FloatingBar)、[Deformable](/reference/Deformable)、[PressGlow](/reference/PressGlow) | 互動玻璃與動態表面                     | 統一層級陰影預設與降低透明度環境的備援樣式              |

## T2 — 媒體展示與未來新規劃

領域導向的媒體組件深化，以及規劃在後續里程碑補齊的全新通用組件。

### 現有媒體組件深化

| 組件                                                                                                  | 目前狀態           | 規劃完善方向                                                |
| ----------------------------------------------------------------------------------------------------- | ------------------ | ----------------------------------------------------------- |
| [PhotoViewer](/reference/PhotoViewer)                                                                 | 全螢幕圖片檢視覆層 | 雙指縮放、雙擊放大、左右滑動切換與資訊抽屜                  |
| [PhotoGrid](/reference/PhotoGrid) 與 [Carousel](/reference/Carousel)                                  | 基礎格線與輪播檢視 | 瀑布流版面、漸進模糊載入佔位與慣性吸附捲動                  |
| [Avatar](/reference/Avatar)、[Thumbnail](/reference/Thumbnail)、[AspectImage](/reference/AspectImage) | 基礎媒體元件       | 堆疊頭像組（`AvatarGroup`）、狀態圓點與載入失敗自動降級縮寫 |

### 規劃新增組件

- **CommandPalette** — 可重用的 `⌘K` / `Ctrl+K` 全局搜尋與指令啟動器，支援分組結果與鍵盤導覽。
- **DataTable** — 支援排序、固定表頭、列選取與空白／載入狀態的響應式資料表。
- **Accordion** — 支援單一展開或多重展開模式的折疊面板群組。
- **Pagination** — 協助長清單與分頁資料集進行結構化分頁導覽。
- **ContextMenu** — 支援右鍵與長按觸發的游標錨點選單。
- **FileDropzone** — 拖放上傳區塊，內建檔案類型篩選、容量驗證與上傳進度呈現。

## 元件功能矩陣

橫向對照 `@ilovecode33/ui` 目前出貨的動效與材質功能，方便一眼看懂每個組件有什麼特效。 `●`
表示內建，`—` 表示沒有。

| 功能     | 說明                                                        |
| -------- | ----------------------------------------------------------- |
| 拖拽變形 | 指標拖拽時，透過共用的 `useDeform` 引擎拉伸／壓縮表面。     |
| 按壓靈動 | 按下時縮小（`:active` scale），鬆開後以共用的彈簧緩動彈回。 |
| 發光特效 | Hover、按壓或選取時的 accent 光暈、反光或聚光。             |
| 玻璃擬態 | 霧面背景模糊材質。                                          |
| 彈簧過渡 | 滑動、彈跳與進出使用彈簧緩動（帶過衝，不只是淡入淡出）。    |

| 元件                                                                                                                                                                                                                                                                                                                                                                                                             | 拖拽變形 | 按壓靈動 | 發光特效 | 玻璃擬態 | 彈簧過渡 |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------: | :------: | :------: | :------: | :------: |
| [UIFoundation](/reference/UIFoundation)、[ThemeProvider](/reference/ThemeProvider)、[AccentProvider](/reference/AccentProvider)                                                                                                                                                                                                                                                                                  |    —     |    —     |    —     |    —     |    —     |
| [ThemeSwitcher](/reference/ThemeSwitcher)                                                                                                                                                                                                                                                                                                                                                                        |    ●     |    ●     |    ●     |    ●     |    ●     |
| [AccentSwitcher](/reference/AccentSwitcher)                                                                                                                                                                                                                                                                                                                                                                      |    —     |    ●     |    —     |    —     |    ●     |
| [PersonalizedAccentSheet](/reference/PersonalizedAccentSheet)                                                                                                                                                                                                                                                                                                                                                    |    —     |    ●     |    —     |    —     |    —     |
| [Button](/reference/Button)                                                                                                                                                                                                                                                                                                                                                                                      |    ●     |    ●     |    ●     |    ●     |    ●     |
| [Card](/reference/Card)                                                                                                                                                                                                                                                                                                                                                                                          |    —     |    —     |    —     |    ●     |    —     |
| [Stack](/reference/Stack) / [Row](/reference/Row)、[Divider](/reference/Divider)                                                                                                                                                                                                                                                                                                                                 |    —     |    —     |    —     |    —     |    —     |
| [Field](/reference/Field)、[FormField](/reference/FormField)、[SearchBar](/reference/SearchBar)                                                                                                                                                                                                                                                                                                                  |    —     |    —     |    —     |    —     |    —     |
| [Segmented](/reference/Segmented)                                                                                                                                                                                                                                                                                                                                                                                |    ●     |    ●     |    ●     |    ●     |    ●     |
| [Switch](/reference/Switch)                                                                                                                                                                                                                                                                                                                                                                                      |    —     |    ●     |    ●     |    ●     |    ●     |
| [Checkbox](/reference/Checkbox)                                                                                                                                                                                                                                                                                                                                                                                  |    —     |    ●     |    ●     |    ●     |    —     |
| [RadioGroup](/reference/RadioGroup)                                                                                                                                                                                                                                                                                                                                                                              |    —     |    ●     |    ●     |    —     |    ●     |
| [DockNavigation](/reference/DockNavigation)                                                                                                                                                                                                                                                                                                                                                                      |    ●     |    —     |    ●     |    ●     |    ●     |
| [Breadcrumb](/reference/Breadcrumb)                                                                                                                                                                                                                                                                                                                                                                              |    —     |    ●     |    —     |    —     |    —     |
| [Disclosure](/reference/Disclosure)、[AlertDialog](/reference/AlertDialog)、[Banner](/reference/Banner)、[Badge](/reference/Badge)                                                                                                                                                                                                                                                                               |    —     |    —     |    —     |    —     |    —     |
| [ProgressBar](/reference/ProgressBar)                                                                                                                                                                                                                                                                                                                                                                            |    —     |    —     |    ●     |    ●     |    —     |
| [EmptyState](/reference/EmptyState)                                                                                                                                                                                                                                                                                                                                                                              |    —     |    —     |    —     |    —     |    —     |
| [Sheet](/reference/Sheet)                                                                                                                                                                                                                                                                                                                                                                                        |    —     |    —     |    —     |    ●     |    ●     |
| [Select](/reference/Select)                                                                                                                                                                                                                                                                                                                                                                                      |    —     |    ●     |    —     |    —     |    ●     |
| [DatePicker](/reference/DatePicker)、[NumberField](/reference/NumberField)、[TextInput](/reference/TextInput) 與 [TextArea](/reference/TextArea)、[Toast](/reference/Toast)                                                                                                                                                                                                                                      |    —     |    —     |    —     |    —     |    —     |
| [DateRangePicker](/reference/DateRangePicker)、[Calendar](/reference/Calendar)                                                                                                                                                                                                                                                                                                                                   |    —     |    ●     |    ●     |    ●     |    ●     |
| [Popover](/reference/Popover)、[ActionSheet](/reference/ActionSheet)、[NavBar](/reference/NavBar)、[List](/reference/List) 與 [ListRow](/reference/ListRow)、[SliderRow](/reference/SliderRow)、[Chip](/reference/Chip)、[Watermark](/reference/Watermark)、[Stat](/reference/Stat) 與 [StatusStat](/reference/StatusStat)、[ActivityIndicator](/reference/ActivityIndicator) 與 [Skeleton](/reference/Skeleton) |    —     |    —     |    —     |    —     |    —     |
| [TabBar](/reference/TabBar)                                                                                                                                                                                                                                                                                                                                                                                      |    —     |    —     |    —     |    ●     |    —     |
| [GlassSurface](/reference/GlassSurface)                                                                                                                                                                                                                                                                                                                                                                          |    ●     |    ●     |    ●     |    ●     |    —     |
| [FloatingBar](/reference/FloatingBar)、[Deformable](/reference/Deformable)                                                                                                                                                                                                                                                                                                                                       |    ●     |    ●     |    ●     |    —     |    —     |
| [PressGlow](/reference/PressGlow)                                                                                                                                                                                                                                                                                                                                                                                |    ●     |    —     |    ●     |    —     |    —     |
| [PhotoViewer](/reference/PhotoViewer)、[PhotoGrid](/reference/PhotoGrid) 與 [Carousel](/reference/Carousel)、[Avatar](/reference/Avatar)、[Thumbnail](/reference/Thumbnail)、[AspectImage](/reference/AspectImage)                                                                                                                                                                                               |    —     |    —     |    —     |    —     |    —     |

規劃中的組件（`CommandPalette`、`DataTable`、`Accordion`、`Pagination`、`ContextMenu`、
`FileDropzone`）尚未存在，未列入本表。
