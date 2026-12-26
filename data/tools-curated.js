/* 工具数据 —— 由 index.html 拆出，独立缓存；字段：name/cat/desc/intro/features[]/tags[]/lang/lic/repo/official */
const DATA = [
  { name:"VS Code", cat:"dev",
    desc:"微软开源的代码编辑器，插件市场庞大，主流语言都能覆盖。",
    intro:"Visual Studio Code（VS Code）是微软开发并开源的代码编辑器，如今是多数技术栈开发者的默认选择。它轻量、启动快，内置智能补全、Git 版本控制、调试器和终端，编辑器加工具链收进同一个窗口。支持 Windows、macOS、Linux 三大平台，配上庞大的扩展市场，常见开发场景都能应付。",
    features:[
      "IntelliSense 智能补全基于语言服务与类型信息，写代码时自动提示变量、函数和属性",
      "扩展市场有数万款插件，语法高亮、调试、格式化、主题、远程开发都有现成的",
      "Git 直接内置：暂存、提交、分支、合并、解决冲突，不用离开编辑器",
      "集成终端，加上多光标编辑，批量改动一次搞定",
      "Remote-SSH、Dev Containers、WSL，直接在远程环境里写代码",
      "MIT 许可，完全免费，跨平台体验一致"
    ],
    tags:["编辑器","IDE","VSCode"], lang:"TypeScript", lic:"MIT", repo:"microsoft/vscode" },

  { name:"Neovim",  cat:"dev",
    desc:"Vim 的深度重构分支，配置改用 Lua，插件系统更现代。",
    intro:"Neovim 是 Vim 的深度扩展分支，想把传统模态编辑器带进现代。配置系统整个换成 Lua，内置 LSP 客户端和终端，插件生态围绕现代 API 重建。对喜欢指尖不离键盘的人来说，它换来的是毫秒级启动和无限制的可定制空间。",
    features:[
      "配置就是一份 Lua 脚本，不用再忍受 vimrc 的晦涩语法",
      "原生内置 LSP 客户端，补全、诊断、跳转不必再装插件",
      "自带终端和终端缓冲区，编辑、运行来回切",
      "C / Lua API 完全可扩展，现代插件管理器生态热闹",
      "极轻量，启动毫秒级，纯终端运行，SSH 远程也飞快",
      "模态编辑范式完整，上手难，但回报也高"
    ],
    tags:["编辑器","TUI","终端"], lang:"C", lic:"Apache-2.0", repo:"neovim/neovim" },

  { name:"Zed",     cat:"dev",
    desc:"Rust 编写的高性能编辑器，多人多光标协作是原生能力。",
    intro:"Zed 用 Rust 编写，出自 Atom 原班人马。GPU 加速渲染加分布式系统设计，编辑器响应跟手，大文件也不卡。多人实时协作是它的招牌，再配上内置 AI 助手，摆明了要做下一代编辑器。",
    features:[
      "文本和 UI 直接走 GPU 渲染，超大文件编辑也顺滑",
      "多人同时编同一个文件，延迟只有几十毫秒",
      "内置 Zed AI 助手，编辑器里直接补全、对话",
      "网络层自研，跨平台远程协作延迟极低",
      "插件系统与语言服务器深度集成，启动很快",
      "Rust 写的，内存占用和稳定性都不错"
    ],
    tags:["编辑器","Rust","协作"], lang:"Rust", lic:"GPL-3.0", repo:"zed-industries/zed" },

  { name:"fzf",     cat:"dev",
    desc:"命令行模糊查找器，列表、文件、历史记录都能秒筛。",
    intro:"fzf 是命令行里的模糊查找器，核心玩法是管道：只要能输出列表的命令，都能接上它即时过滤。乱序敲几个字符，它就从几万条结果里捞出你要的那一条。终端重度用户基本人手一个。",
    features:[
      "关键词随便什么顺序输入，海量列表即时过滤",
      "文件列表、命令历史、进程、git 提交记录，统统能查",
      "自带预览窗，文件内容、提交详情实时看",
      "两阶段、多阶段选择，一次挑多个",
      "单个静态二进制，零依赖，体积小，速度快",
      "和 shell 命令自由拼管道，可玩性很高"
    ],
    tags:["CLI","终端","模糊查找"], lang:"Go", lic:"MIT", repo:"junegunn/fzf" },

  { name:"ripgrep", cat:"dev",
    desc:"递归搜索文件，比 grep 快得多，默认尊重 .gitignore。",
    intro:"ripgrep（rg）是 Rust 写的命令行递归文本搜索工具。多线程加 SIMD 加速，搜整个代码库明显快过传统 grep，默认还尊重 .gitignore、自动跳过二进制文件。现在开发者搜代码，多半先敲 rg。",
    features:[
      "多线程加 SIMD 加速，比 grep 快数倍到数十倍",
      "默认遵守 .gitignore / .ignore，搜出来的都是有效结果",
      "内置 Rust regex 引擎，正则语法支持齐全",
      "自动跳过二进制文件，编码检测、彩色输出都有",
      "可并行搜索，结果能接管道",
      "跨平台静态二进制，下载就能用"
    ],
    tags:["CLI","搜索","终端"], lang:"Rust", lic:"MIT / Apache-2.0", repo:"BurntSushi/ripgrep" },

  { name:"Nushell", cat:"dev",
    desc:"以结构化数据为核心的现代 shell，管道里直接操作表格对象。",
    intro:"Nushell 是个现代 shell，核心理念就一条：数据要结构化。它的管道里，文件、HTTP 响应、配置文件都是表格和对象，可以直接过滤、排序、聚合，不再是纯文本。可以当成 Unix 世界的 PowerShell，用命令处理数据有点像写 SQL。",
    features:[
      "命令输出是表格和对象，不是裸文本",
      "ls | where size > 10mb | sort-by modified，一条链看清",
      "HTTP 请求、JSON / YAML / TOML 解析、数据库查询都内置",
      "自动补全和帮助文档做得细",
      "跨平台单二进制，装好就能用",
      "能写脚本，自动化和数据管道都合适"
    ],
    tags:["Shell","终端","数据"], lang:"Rust", lic:"MIT", repo:"nushell/nushell" },

  { name:"Lazygit", cat:"dev",
    desc:"终端里的 Git TUI，提交、变基这些操作按键就完成。",
    intro:"Lazygit 跑在终端里，把繁琐的 Git 命令行流程收进一个清爽的可视界面：提交、暂存、rebase、解决冲突，都变成一次按键的事。单文件、无依赖，什么终端都能跑，Git 操作效率明显提上来。",
    features:[
      "stage、commit、push、pull、rebase、cherry-pick 都能按键完成",
      "交互式 rebase 和冲突解决，界面直观，不用烧脑",
      "diff 看到文件和行级，改了什么一目了然",
      "Git 日志、stash、worktree 都能管",
      "单二进制零依赖，终端里随手打开",
      "键位和主题高度可定制"
    ],
    tags:["CLI","Git","终端"], lang:"Go", lic:"MIT", repo:"jesseduffield/lazygit" },

  { name:"Ruff",    cat:"dev",
    desc:"Python 代码检查与格式化，Rust 实现，跑一遍毫秒级。",
    intro:"Ruff 是 Rust 编写的 Python linter 和格式化工具，快到比大多数语言的本体还快。flake8、isort、black、pyupgrade 这些工具的能力合并成一个，内置规则上千条，还能自动修复。不少 Python 项目已经直接拿它当默认配置。",
    features:[
      "lint 和格式化都是毫秒级，速度远超传统工具",
      "flake8、isort、black、pyupgrade，一个工具全包了",
      "内置规则上千条，细粒度配置、按需忽略",
      "带自动修复，一次修掉大批问题",
      "IDE 和 pre-commit 集成做得好",
      "Rust 实现，跨平台单二进制"
    ],
    tags:["Lint","Python","格式化"], lang:"Rust", lic:"MIT / Apache-2.0", repo:"astral-sh/ruff" },

  { name:"Bun",     cat:"dev",
    desc:"JavaScript 运行时、打包器、包管理器三合一，速度很快。",
    intro:"Bun 用 Zig 编写，把 JavaScript 运行时、打包器和包管理器合成一个工具，内置 JavaScriptCore 引擎。想法是用一个工具替掉 Node.js 加 npm 加 webpack 的组合。启动和执行都快，API 兼容 Node.js 与 npm，迁移成本低。",
    features:[
      "基于 JavaScriptCore 引擎，启动和执行都快",
      "内置包管理器，比 npm 快一个量级，workspaces 和 lockfile 都支持",
      "打包器、HMR 热更新内置，TypeScript 直接可用",
      "测试运行器和 HTTP 服务器也内置了",
      "API 兼容 Node.js 和 npm，迁过去成本低",
      "一个二进制，运行时、打包、依赖管理全管"
    ],
    tags:["Runtime","JS","打包器"], lang:"Zig", lic:"MIT", repo:"oven-sh/bun" },

  { name:"OBS Studio", cat:"media",
    desc:"开源免费的录屏与直播推流软件，跨平台。",
    intro:"OBS Studio 开源免费，录屏和直播推流都归它管，Windows / macOS / Linux 都有版本。游戏、摄像头、屏幕都能录，场景切换、滤镜、混音器齐活，也能直接推流到各大直播平台。主播和创作者用它的最多。",
    features:[
      "屏幕、游戏、摄像头，都能录",
      "多场景多源，切换灵活",
      "滤镜、混音器、文字与图像源内置",
      "支持 RTMP 推流直播",
      "跨平台，开源免费",
      "社区插件量大，功能可以往外扩"
    ],
    tags:["直播","录屏","开源"], lang:"C++", lic:"GPL-2.0", repo:"obsproject/obs-studio" },

  { name:"Ollama", cat:"ai",
    desc:"本机一条命令跑开源大模型（Llama、Mistral 等），可离线。",
    intro:"Ollama 让你在本地用一条命令跑起主流开源大语言模型，Llama、Mistral、Qwen 都在列。下载模型、量化、推理这些复杂步骤被它全部包掉，几分钟就有一个可用的本地 LLM。离线也能跑，数据不出本机，隐私敏感的场合合适。",
    features:[
      "ollama run llama3，一条命令下载并运行模型",
      "Llama、Mistral、Qwen 等主流开源 LLM 和多模态模型都支持",
      "暴露 OpenAI 兼容的本地 API，各类应用接进来方便",
      "GPU / CPU、Metal / CUDA，硬件自动识别",
      "服务跑在本地，离线可用，隐私数据不出机器",
      "macOS、Linux、Windows 都支持"
    ],
    tags:["LLM","本地","推理"], lang:"Go", lic:"MIT", repo:"ollama/ollama" },

  { name:"vLLM",   cat:"ai",
    desc:"高吞吐 LLM 推理服务平台，PagedAttention 明显提速。",
    intro:"vLLM 是高吞吐、内存高效的 LLM 推理与服务平台。它提出的 PagedAttention 用分页方式管 GPU 显存，内存碎片明显减少，大模型在高并发下也能跑出接近峰值的吞吐。生产环境部署大模型服务，常用它当引擎。",
    features:[
      "PagedAttention 分页管理显存，GPU 内存碎片基本消除",
      "Continuous batching，高并发时吞吐明显上去",
      "主流模型和多种量化方案都能明显加速",
      "带 OpenAI 兼容 API 服务，直接对外提供推理",
      "NVIDIA、AMD 等多种硬件后端都支持",
      "架构模块化，二次开发和扩展方便"
    ],
    tags:["推理","服务","LLM"], lang:"Python", lic:"Apache-2.0", repo:"vllm-project/vllm" },

  { name:"LangChain", cat:"ai",
    desc:"搭建大模型应用的框架与工具集，把模型、数据、工具串起来。",
    intro:"LangChain 是构建大语言模型应用的框架与工具集，提供连接模型、数据、工具和外部服务的抽象，搭 RAG（检索增强生成）、Agent、复杂工作流都省事。配套的 LangGraph 负责有状态、多智能体的编排，LLM 应用开发里出镜率很高。",
    features:[
      "Chain 与 LCEL，LLM 管道可以组合着搭",
      "Agent 能自动调用工具，把多步任务跑完",
      "集成数量大：向量库、文档加载器、模型提供商都有现成的",
      "LangGraph 面向有状态、多智能体应用做编排",
      "Python 和 JavaScript 两种语言都能用",
      "社区活跃，集成一直在更新"
    ],
    tags:["框架","LLM","Agent"], lang:"Python", lic:"MIT", repo:"langchain-ai/langchain" },

  { name:"Whisper", cat:"ai",
    desc:"OpenAI 开源的语音识别模型，多语言转写抗噪稳。",
    intro:"Whisper 是 OpenAI 开源的语音识别（ASR）模型，在海量多语言数据上训练出来。噪声、口音都不太影响它，支持数十种语言转写，还能顺手翻译成英文。如今它是语音转写的事实标准，faster-whisper 等加速实现都是社区围着它做的。",
    features:[
      "多语言识别，数十种语言可转写",
      "语音翻译：什么语言都能转成英文",
      "噪声和口音不敏感，鲁棒性高",
      "tiny 到 large 多种规格，按算力换精度",
      "可离线在本机跑，GPU 也行",
      "社区工具和加速实现数量大"
    ],
    tags:["语音","ASR","转写"], lang:"Python", lic:"MIT", repo:"openai/whisper" },

  { name:"HandBrake", cat:"media",
    desc:"开源视频转码器，常见视频格式都能转成通用格式。",
    intro:"HandBrake 是开源的视频转码工具，绝大多数视频格式都能转成 MP4 / MKV 这类通用格式。预设多、支持硬件加速、能批量转码，压体积、转格式、跨设备播放都靠它，还完全免费。",
    features:[
      "常见格式基本都能转成 MP4 / MKV",
      "预设丰富，转码一键就开",
      "硬件加速：NVENC / VAAPI / VideoToolbox",
      "批量转码，断点可续",
      "裁剪、字幕、音频轨处理都覆盖",
      "开源免费，跨平台"
    ],
    tags:["转码","视频","开源"], lang:"C", lic:"GPL-2.0", repo:"HandBrake/HandBrake" },

  { name:"Transformers", cat:"ai",
    desc:"Hugging Face 模型库，一行代码加载数千个预训练模型。",
    intro:"Transformers 是 Hugging Face 的模型工具库，用一个统一 API 封装了数千个预训练模型，自然语言处理、计算机视觉、语音等多模态任务都覆盖。一行代码加载并使用模型，配 Pipeline 能快速搭出应用。研究和生产都拿它当底座。",
    features:[
      "数千个预训练模型，统一 API 一行加载",
      "NLP、计算机视觉、语音、多模态任务都覆盖",
      "Pipeline 一行代码，应用很快搭起来",
      "和 Hugging Face Hub、Datasets 深度集成",
      "支持微调与训练，性能表现好",
      "跨框架支持，社区更新勤"
    ],
    tags:["模型库","NLP","预训练"], lang:"Python", lic:"Apache-2.0", repo:"huggingface/transformers" },

  { name:"ComfyUI", cat:"ai",
    desc:"节点工作流的扩散模型界面，生成流程可视化、好扩展。",
    intro:"ComfyUI 把扩散模型的图像生成过程做成可拖拽连线的节点，复杂的生成流程因此变得可视、可复现、可扩展。ControlNet、LoRA 加上大量自定义节点配合起来，它已经是 AI 图像创作的主力工具。",
    features:[
      "工作流是节点式的，拖拽连线组装生成流程",
      "ControlNet、LoRA、自定义节点，可选的很多",
      "工作流能存成 JSON 或带在图片里，随时复现分享",
      "扩展性强，自定义节点社区活跃",
      "GPU 利用率高，性能不差",
      "流程可视化，调试时定位问题快"
    ],
    tags:["图像生成","工作流","节点"], lang:"Python", lic:"GPL-3.0", repo:"Comfy-Org/ComfyUI" },

  { name:"LocalAI", cat:"ai",
    desc:"本地跑 AI 模型的运行时，接口兼容 OpenAI API。",
    intro:"LocalAI 是本地运行 AI 模型的开源运行时，接口与 OpenAI API 兼容。LLM、图像生成、语音合成都能在本地跑，现有的 OpenAI 集成直接接上，代码不用改。推理后端有好几种，Docker 一键部署。",
    features:[
      "API 与 OpenAI 兼容，直接替换，代码不动",
      "LLM、图像生成、TTS 等多模态模型都支持",
      "后端抽象：llama.cpp、ONNX 等推理引擎可选",
      "GPU 加速，多个模型可同部署",
      "Docker 部署，拉起来就跑",
      "全部在本地运行，隐私稳妥"
    ],
    tags:["LLM","本地","兼容"], lang:"Go", lic:"Apache-2.0", repo:"mudler/LocalAI" },

  { name:"Penpot",     cat:"design",
    desc:"开源在线协作设计工具，Figma 的开源替代，支持实时协作。",
    intro:"Penpot 是开源、基于 Web 的协作设计工具，定位 Figma 的开源替代。实时多人协作、设计系统、完整的 UI 设计功能都有，还能自托管，设计数据完全在自己手里。格式采用开放的 SVG，不绑定供应商。",
    features:[
      "开源，可自托管，数据自己说了算",
      "多人实时协作，同画布编辑",
      "设计系统有组件、变量、样式管理",
      "格式是开放的 SVG，不绑供应商",
      "UI 设计功能集完整",
      "有插件系统，能力可以扩展"
    ],
    tags:["UI设计","协作","Figma"], lang:"Clojure", lic:"MPL-2.0", repo:"penpot/penpot" },

  { name:"Excalidraw", cat:"design",
    desc:"手绘风在线白板，画草图、流程图、示意图都顺手。",
    intro:"Excalidraw 是手绘风格的白板工具，画出来的东西像随手画的草图，适合画草图、流程图、做头脑风暴。它开源，在线就能用，也能嵌进 Obsidian 这类工具里。实时协作让团队几个人能在同一块白板上边画边讨论。",
    features:[
      "手绘美学，看着像随手画的草图",
      "图形、箭头、文本、自由线条都能画",
      "白板实时协作，多人同绘",
      "可导出 SVG / PNG",
      "开源，可嵌入可扩展，Obsidian、Miro 都行",
      "在线即用，也支持自托管"
    ],
    tags:["白板","手绘","流程图"], lang:"TypeScript", lic:"MIT", repo:"excalidraw/excalidraw" },

  { name:"Gouache",    cat:"design",
    desc:"开源矢量图形编辑器，做 UI 和品牌设计用。",
    intro:"Gouache 是面向 UI 与品牌设计的开源矢量图形编辑器。界面干净现代，矢量编辑能力扎实，路径、形状、贝塞尔曲线这些核心操作都在。设计师做界面稿、品牌形象的视觉产出，可以拿它试试。",
    features:[
      "路径、形状、贝塞尔曲线，矢量编辑核心都有",
      "功能围绕 UI 与品牌设计来组织",
      "界面干净、现代",
      "开源，跨平台",
      "设计资产管理与导出支持"
    ],
    tags:["矢量","UI设计"], lang:"TypeScript", lic:"MIT", repo:"", official:"https://gouache.com/"},

  { name:"GIMP",       cat:"design",
    desc:"开源位图图像编辑器，图层蒙版俱全，Photoshop 的替代。",
    intro:"GIMP（GNU Image Manipulation Program）是开源位图图像编辑器，算是 Photoshop 的事实开源替代。图层、蒙版、通道、滤镜、修图能力齐全，支持众多图像格式与色彩管理，还能靠脚本和插件继续往外扩。",
    features:[
      "图层、蒙版、通道、滤镜、修图，功能集完整",
      "图像格式支持广，色彩管理也有",
      "Script-Fu / Python 脚本加插件系统，扩展空间大",
      "能批量处理，工作流程可自动化",
      "跨平台，免费开源",
      "社区活跃，教程量非常大"
    ],
    tags:["图像编辑","位图"], lang:"C", lic:"GPL-3.0", repo:"GNOME/gimp" },

  { name:"Inkscape",   cat:"design",
    desc:"开源 SVG 矢量编辑器，各类矢量图形都能建能改。",
    intro:"Inkscape 是开源的 SVG 矢量图形编辑器，SVG 就是它的原生格式。矢量编辑功能集完整：路径编辑、布尔运算、渐变、图案、文字路径都在，再靠扩展与滤镜继续往外扩。",
    features:[
      "SVG 原生支持，矢量编辑功能集完整",
      "路径、节点、贝塞尔曲线、布尔运算，编辑工具全",
      "渐变、图案、文字路径都支持",
      "扩展、滤镜、插件，可继续加能力",
      "跨平台，免费开源",
      "多种矢量 / 位图格式可导入导出"
    ],
    tags:["矢量","SVG"], lang:"C++", lic:"GPL-3.0", repo:"inkscape/inkscape" },

  { name:"Blender",    cat:"design",
    desc:"开源 3D 套件：建模、动画、渲染、视频剪辑全包。",
    intro:"Blender 是功能完整的开源 3D 创作套件：建模、雕刻、骨骼绑定、动画、渲染、合成、视频剪辑，甚至自带游戏引擎。个人创作者和影视工作室都有人用，社区、教程、素材库的量都很大。",
    features:[
      "建模、雕刻、绑定、动画，3D 工作流完整走通",
      "Cycles 路径追踪渲染器，出片能到照片级",
      "合成器和视频编辑（VSE）内置",
      "有游戏引擎，支持实时预览",
      "社区、教程、素材库规模都大",
      "完全开源免费，跨平台"
    ],
    tags:["3D","动画","渲染"], lang:"C++", lic:"GPL-2.0", repo:"blender/blender" },

  { name:"Homebrew",  cat:"sys",
    desc:"macOS 上的包管理器（Linux 也行），brew 一条命令装软件。",
    intro:"Homebrew 是 macOS（也支持 Linux）上的免费开源包管理器。一条 brew install 就能装数千款命令行工具和应用程序，依赖归它管，升级可以自动化，macOS 的开发体验里基本是标配。社区维护的 tap 机制让软件包一直往外扩。",
    features:[
      "装软件就一条命令：brew install <软件>",
      "formulae 和 casks，软件包数量大",
      "依赖管理、自动升级都管",
      "tap 机制，社区维护扩展仓库",
      "macOS、Linux 都能跑",
      "完全开源，体系成熟"
    ],
    tags:["包管理","macOS","brew"], lang:"Ruby", lic:"Apache-2.0", repo:"Homebrew/brew" },

  { name:"Syncthing", cat:"host",
    desc:"开源跨设备文件同步，点对点传输，不经云端中转。",
    intro:"Syncthing 做持续、点对点（P2P）的文件同步：你的设备之间直接同步，不经云端中转，也不用注册账号，数据端到端加密。多台电脑、服务器的文件想保持实时一致，用它挺合适，隐私和数据都握在自己手里。",
    features:[
      "点对点同步，不经过云中转",
      "持续实时同步，冲突自动处理",
      "端到端加密，数据安全",
      "Web 管理界面，设备配对简单",
      "跨平台、开源，不用注册账号",
      "可以只挑特定文件夹共享"
    ],
    tags:["同步","文件","P2P"], lang:"Go", lic:"MPL-2.0", repo:"syncthing/syncthing" },

  { name:"Tailscale", cat:"net",
    desc:"基于 WireGuard 的零配置组网，把设备连成私有网络。",
    intro:"Tailscale 是基于 WireGuard 的零配置私有组网工具。分布在各地、不同网络里的设备，它能拼成一个加密的 mesh 网络，远程访问安全打通，端口转发都不用设。身份走 SSO，访问控制做得细，个人使用有免费额度。",
    features:[
      "零配置 VPN，NAT 穿透和打洞自动完成",
      "端到端加密隧道，底层是 WireGuard",
      "访问控制按身份走：SSO、设备管理",
      "个人使用免费",
      "Windows、macOS、Linux、iOS、Android、路由器都有客户端",
      "远程访问安全打通，端口转发省了"
    ],
    tags:["组网","VPN","WireGuard"], lang:"Go", lic:"BSD-3-Clause", repo:"tailscale/tailscale" },

  { name:"Caddy",     cat:"host",
    desc:"零配置的现代 Web 服务器，HTTPS 证书自动签发续期。",
    intro:"Caddy 是零配置的现代 Web 服务器，默认就自动获取并续期 Let's Encrypt 的 HTTPS 证书。配置格式 Caddyfile 清晰易读，安全默认值给得足。反向代理、负载均衡、TLS 终结都支持，单二进制部署，站点要快速上线很合适。",
    features:[
      "HTTPS 全自动：Let's Encrypt 证书获取、续期不用管",
      "Caddyfile 配置格式清晰好读",
      "反向代理、负载均衡、TLS 终结都支持",
      "内置模块多，还有扩展系统",
      "单二进制，部署省事",
      "默认配置把安全放在第一位"
    ],
    tags:["Web服务器","HTTPS"], lang:"Go", lic:"Apache-2.0", repo:"caddyserver/caddy" },

  { name:"Ansible",   cat:"sys",
    desc:"走 SSH 的无代理运维自动化，配置写成代码。",
    intro:"Ansible 是简单、无代理、配置即代码的自动化与编排工具。它通过 SSH 连目标主机，用 YAML 写的 playbook 部署软件、配置系统、编排发布。目标机器上不用装 agent，靠 inventory 管理，规模扩到上千台主机也行。",
    features:[
      "无代理：走 SSH 连接，目标机不用装 agent",
      "playbook 用 YAML 写，可读，也好维护",
      "模块和角色（role）数量多，按需挑",
      "inventory 管理主机，上千台规模撑得住",
      "社区活跃，Ansible Galaxy 里资源多",
      "配置管理、部署、编排都对口"
    ],
    tags:["自动化","运维","配置"], lang:"Python", lic:"GPL-3.0", repo:"ansible/ansible" },

  { name:"Htop",      cat:"sys",
    desc:"交互式进程监视器，比 top 直观，CPU、内存实时可见。",
    intro:"htop 是传统 top 的增强版：交互式进程监视器。CPU、内存、进程信息用彩色界面直观展示，鼠标键盘都能操作，kill 进程、调优先级、搜索过滤直接办。排查系统负载、找高占用进程，常用它。",
    features:[
      "CPU / 内存 / 进程直观展示，颜色区分",
      "kill、renice、暂停，进程管理顺手做",
      "进程可搜索、可过滤",
      "显示项与列可自定义",
      "跨平台，单文件轻量二进制",
      "鼠标加键盘，两套操作都行"
    ],
    tags:["进程","监控","终端"], lang:"C", lic:"GPL-2.0", repo:"htop-dev/htop" },

  { name:"Yazi",      cat:"sys",
    desc:"Rust 写的终端文件管理器，预览快，还能装插件。",
    intro:"Yazi 是用 Rust 编写的终端文件管理器。TUI 界面清爽，文件预览是秒级的，图片、视频、代码、PDF 都能看，插件系统也留了口子。批量操作、多标签、书签都有，键盘驱动，终端里的文件管理也是现代体验。",
    features:[
      "Rust 编写，启动、导航都快",
      "图片、视频、代码、PDF，预览类型多",
      "有插件系统，社区插件不少",
      "批量操作、多标签、书签都齐",
      "TUI 清爽，交互全靠键盘",
      "跨平台，终端里打开就用"
    ],
    tags:["文件管理","TUI","终端"], lang:"Rust", lic:"GPL-3.0", repo:"sxyazi/yazi" },

  { name:"Nmap",      cat:"net",
    desc:"网络探测与安全扫描：端口扫描、服务识别。",
    intro:"Nmap（Network Mapper）是经典的网络探测与安全审计工具：发现主机、扫描端口、识别服务与版本、探测操作系统指纹，配上 NSE 脚本引擎还能做大量自动化安全检测。网络工程师和安全研究者基本都装一个。",
    features:[
      "主机发现、端口扫描，扫描方式有好几种",
      "服务和版本都能识别",
      "可以探测操作系统指纹",
      "NSE 脚本引擎，内置脚本量大",
      "跨平台命令行工具",
      "报告格式可选多种，方便后续分析"
    ],
    tags:["网络","安全","扫描"], lang:"C", lic:"Nmap License", repo:"nmap/nmap" },

  { name:"Tmux",      cat:"dev",
    desc:"终端复用器：一个窗口多会话，能分屏，任务不掉线。",
    intro:"Tmux 是终端复用器：一个终端窗口里能同时跑多个会话、切成多个窗格，还能随时分离再重新接回来。长任务挂着，断开或退出终端都不影响，回头 attach 继续。配上脚本和快捷键，它就成了高效终端工作流的核心。",
    features:[
      "一个窗口里多窗口多窗格，切换、调布局都自由",
      "会话持久：detach 走人，重新 attach 时一切还在",
      "窗口窗格能重命名、交换、旋转、最大化",
      "同步窗格，一条命令几个窗格一起执行",
      "键位、状态栏、主题都能改，定制空间大",
      "跨平台，Unix 类系统基本都能跑"
    ],
    tags:["终端","复用器","TUI"], lang:"C", lic:"ISC", repo:"tmux/tmux" },

  { name:"pnpm",      cat:"dev",
    desc:"快且省磁盘的 JS 包管理器，靠硬链接和内容寻址存储。",
    intro:"pnpm 是快且省磁盘空间的 JavaScript 包管理器。它用全局内容寻址存储，包全部以硬链接方式共享，装多个项目也不重复占盘，安装速度和成功率都不错。monorepo 工作区原生支持，大型前端项目里它是默认选择之一。",
    features:[
      "全局内容寻址存储加硬链接，包不重复占磁盘",
      "安装快，增量安装、并行下载都支持",
      "node_modules 结构严格，幽灵依赖被挡住",
      "monorepo workspaces 原生支持，跨项目依赖能链接",
      "lockfile 与 npm 兼容，迁过去成本低",
      "脚本运行、依赖管理内置"
    ],
    tags:["包管理","JS","Monorepo"], lang:"TypeScript", lic:"MIT", repo:"pnpm/pnpm" },

  { name:"Deno",      cat:"dev",
    desc:"现代 JS/TS 运行时：零配置，工具链内置，带权限模型。",
    intro:"Deno 是 Node.js 原作者 Ryan Dahl 做的现代 JavaScript / TypeScript 运行时，针对早期 Node 的痛点重新设计：TypeScript 支持、打包器、测试运行器、linter 这些工具链内置，安全上采用基于权限的模型，不用配置就能跑，生态也在快速成长。",
    features:[
      "TypeScript 直接运行，tsconfig 都不用写",
      "打包器、格式化器、linter、测试运行器内置",
      "默认没有文件系统 / 网络访问权限，按申请放行",
      "标准库量大，包管理器（deno add）内置",
      "Node.js 与 npm 包也能用",
      "Rust 编写，性能不错"
    ],
    tags:["Runtime","JS","TS"], lang:"Rust", lic:"MIT", repo:"denoland/deno" },

  { name:"esbuild",   cat:"dev",
    desc:"Go 写的 JS / TS 打包器与转译器，快一个数量级。",
    intro:"esbuild 是 JavaScript / TypeScript 打包器与转译器，用 Go 编写。它比 webpack、Rollup 这类传统工具快一到两个数量级，如今很多前端项目默认用它。tree shaking、代码分割、CSS 处理都支持，各类框架和构建工具也能深度集成。",
    features:[
      "构建与转译快，比传统工具快 10–100 倍",
      "JavaScript、TypeScript、JSX、CSS、JSON 都支持",
      "tree shaking、代码分割、压缩内置",
      "Go 编写，单二进制，安装零依赖",
      "有插件系统，各种构建流程能接进去",
      "单当转译器用也行"
    ],
    tags:["打包器","JS","转译器"], lang:"Go", lic:"MIT", repo:"evanw/esbuild" },

  { name:"Astro",     cat:"dev",
    desc:"面向内容站点的 Web 框架，默认零 JS，UI 框架可混用。",
    intro:"Astro 是面向内容站点的 Web 框架，核心理念是默认零 JS：页面默认不输出 JavaScript，性能很好，同时又能把 React、Vue、Svelte 这些 UI 框架混用在同一个项目里。内容集合、岛屿架构、图片组件都做得不错，内容站、文档站、营销站选它的多。",
    features:[
      "页面默认零 JS，加载很快",
      "岛屿架构：交互只在需要的地方激活",
      "React / Vue / Svelte / Solid 可以混着用",
      "内容集合支持 Markdown / MDX / 数据文件，带类型安全",
      "图片组件内置，优化和响应式自动做",
      "SSR / SSG / 混合输出，部署一键"
    ],
    tags:["框架","SSG","内容"], lang:"TypeScript", lic:"MIT", repo:"withastro/astro" },

  { name:"Llama.cpp", cat:"ai",
    desc:"纯 C/C++ 的大模型推理，CPU、轻量硬件也能跑。",
    intro:"Llama.cpp 用纯 C/C++ 实现大语言模型的推理与微调，目标是让大模型跑在 CPU、笔记本甚至树莓派这类轻量硬件上，不需要 GPU 和深度学习框架。Llama、Mistral、Qwen 等大量模型的量化推理都支持，自带命令行工具和推理服务器，本地跑大模型它算基础设施之一。",
    features:[
      "纯 C/C++，无依赖，CPU 就能跑，不需要 GPU",
      "Llama、Mistral、Qwen、Gemma，支持的模型量大",
      "Q4 / Q5 / Q8 量化推理，小内存也能跑大模型",
      "推理服务器内置，API 兼容 OpenAI",
      "命令行工具，一条命令单轮问答",
      "Linux、macOS、Windows、ARM 都能跑"
    ],
    tags:["LLM","本地","推理"], lang:"C++", lic:"MIT", repo:"ggml-org/llama.cpp" },

  { name:"Qdrant",    cat:"ai",
    desc:"高性能向量数据库，语义搜索与 RAG 的底座。",
    intro:"Qdrant 是高性能向量数据库，专为语义搜索和机器学习工作负载优化。向量和关联的载荷（payload）存在一起，过滤能力强，索引与量化方案多种，RAG（检索增强生成）和语义搜索里它是核心组件。REST / gRPC API 都有，Docker 部署一条命令。",
    features:[
      "向量存储与检索性能高，语义搜索延迟低",
      "标量属性和向量结合的过滤，检索打得准",
      "量化加索引，省内存也提速度",
      "REST / gRPC API，多语言客户端 SDK",
      "分布式部署、水平扩展支持",
      "Docker 一键部署，可观测性自带"
    ],
    tags:["向量数据库","RAG","搜索"], lang:"Rust", lic:"Apache-2.0", repo:"qdrant/qdrant" },

  { name:"Diffusers", cat:"ai",
    desc:"Hugging Face 扩散模型库，统一 API 做图像视频生成。",
    intro:"Diffusers 是 Hugging Face 的扩散模型库，提供一套统一易用的 API，加载和运行 Stable Diffusion、ControlNet 等大量扩散模型，覆盖图像生成、视频生成、超分辨率等任务。配上 Hub 上的模型资源，它是做 AI 图像 / 视频生成应用的常用工具。",
    features:[
      "统一 API，大量扩散模型可加载运行",
      "图像生成、视频生成、超分辨率等任务都支持",
      "Pipeline 把完整推理流程一键串起来",
      "与 Hub 深度集成，模型随取随用",
      "多种量化与加速方案可选",
      "自定义模型与调度器能插进来，扩展性好"
    ],
    tags:["图像生成","扩散","视频生成"], lang:"Python", lic:"Apache-2.0", repo:"huggingface/diffusers" },

  { name:"Gradio",    cat:"ai",
    desc:"几行 Python 给 ML 模型套一个 Web 界面。",
    intro:"Gradio 用来给机器学习模型快速搭 Web 界面：几行 Python，模型的输入输出就变成干净好用的网页，不需要前端知识。文本、图像、音频、视频、文件等组件齐全，做演示、内部工具、快速原型都合适，本地或云端都能部署。",
    features:[
      "Web UI 几分钟搭好，前端知识用不上",
      "组件多：文本、图像、音频、视频、文件、数据",
      "类型自动映射，模型函数直接连",
      "分享链接内置，演示一键对外",
      "本地或云端（Spaces 等）都能部署",
      "主题可定制，布局响应式"
    ],
    tags:["ML","UI","原型"], lang:"Python", lic:"Apache-2.0", repo:"gradio-app/gradio" },

  { name:"Krita",     cat:"design",
    desc:"开源数字绘画软件，笔刷引擎专业，带动画功能。",
    intro:"Krita 面向插画师、概念设计师和漫画作者，是专业的开源数字绘画软件。笔刷引擎好用、预设多，动画有时间轴和洋葱皮这些完整功能，文件格式与图层支持量大，还有纹理笔刷和色彩管理。免费数字绘画里，提它的人最多。",
    features:[
      "笔刷引擎专业，预设量大，手感自然",
      "动画功能完整：时间轴、洋葱皮、帧插值",
      "图层、剪裁蒙版、选择与变换工具齐",
      "PSD、OpenRaster 等格式都支持",
      "纹理笔刷、色彩管理、HDR 都有",
      "有插件系统，跨平台，免费开源"
    ],
    tags:["数字绘画","插画","动画"], lang:"C++", lic:"GPL-3.0", repo:"KDE/krita" },

  { name:"Kdenlive",  cat:"design",
    desc:"开源非线性视频剪辑：多轨、滤镜、关键帧动画。",
    intro:"Kdenlive 是专业的开源非线性视频编辑软件：多轨时间线剪辑，滤镜与转场量大，关键帧动画逐属性控制，4K 与 HDR 工作流能处理，字幕编辑和音频工具也自带。个人和小型团队做视频创作够用，Linux 生态下它算头部编辑器。",
    features:[
      "非线性剪辑，多轨时间线，控制精确到帧",
      "滤镜、转场、特效可选的多",
      "关键帧动画，逐个属性精细调",
      "4K 与 HDR 工作流支持",
      "音视频多格式导入，字幕可编辑",
      "跨平台开源，插件可选的多"
    ],
    tags:["视频剪辑","NLE"], lang:"C++", lic:"GPL-3.0", repo:"KDE/kdenlive" },

  { name:"draw.io",   cat:"design",
    desc:"免费在线图表与流程图工具，支持 diagram-as-code，可自托管。",
    intro:"draw.io（diagrams.net）是免费的在线图表与流程图工具。流程图、UML、网络拓扑、电路图、组织架构图都画得了，拖拽画布、自动对齐、实时协作配套。还支持 diagram-as-code，用 SVG / XML 嵌入与渲染。免费在线用，也能自托管。",
    features:[
      "图表类型多：流程图、UML、网络、电路、组织架构图",
      "画布拖拽，自动对齐和引导线帮忙排版",
      "实时协作，多人共享编辑",
      "diagram-as-code：SVG / XML 可嵌入渲染",
      "PNG、SVG、PDF 等格式导入导出都行",
      "免费使用，可自托管，开源"
    ],
    tags:["图表","流程图","UML"], lang:"TypeScript", lic:"Apache-2.0", repo:"jgraph/drawio" },

  { name:"Docker",    cat:"host",
    desc:"容器引擎，应用连环境打包成镜像，到哪跑都一样。",
    intro:"Docker 是容器平台：应用连同依赖、运行时、系统工具打包成一个轻量可移植的镜像，开发、测试、生产环境表现一致。镜像仓库资源丰富（Docker Hub、私有 registry），多容器编排也支持，如今应用交付与部署基本都走它。",
    features:[
      "镜像加容器打包，环境隔离、可复现",
      "Docker Hub、私有 registry，镜像仓库资源多",
      "Dockerfile 声明式构建自定义镜像",
      "compose 编排多容器，几个服务一键起来",
      "网络、卷、资源限制都能管",
      "Windows、macOS、Linux、ARM 都支持"
    ],
    tags:["容器","DevOps","镜像"], lang:"Go", lic:"Apache-2.0", repo:"moby/moby" },

  { name:"Kubernetes", cat:"host",
    desc:"容器编排平台：自动部署、扩缩容、故障自愈。",
    intro:"Kubernetes（K8s）是业界标准的容器编排平台，自动管理容器化应用的部署、扩缩容、负载均衡与故障恢复，你用声明式 API 描述期望状态就行。Helm、operator、服务网格这些资源围着它长，云原生应用基本都拿它当基础设施。",
    features:[
      "容器编排：部署、滚动更新、扩缩容自动化",
      "自愈能力：自动重启、存活探针兜底",
      "服务发现、负载均衡、Ingress 都有",
      "期望状态用 YAML 描述，API 是声明式的",
      "Helm、operator、服务网格、CI/CD，资源多",
      "跨云、本地、混合环境都能部署"
    ],
    tags:["编排","云原生","DevOps"], lang:"Go", lic:"Apache-2.0", repo:"kubernetes/kubernetes" },

  { name:"Prometheus", cat:"host",
    desc:"监控系统：时序库加 PromQL 查询，配告警。",
    intro:"Prometheus 是开源监控与告警系统，云原生监控里它是核心组件。指标靠拉取（scrape）各服务采集，PromQL 查询语言做灵活计算，告警规则和 Alertmanager 的路由机制配套。系统监控选型，它最常见。",
    features:[
      "指标采集加时间序列存储",
      "PromQL 查询语言，指标计算灵活",
      "告警规则内置，Alertmanager 负责路由与抑制",
      "节点、进程、中间件，exporter 资源多",
      "服务发现、多维标签支持",
      "单个 Go 二进制，跨平台"
    ],
    tags:["监控","告警","指标"], lang:"Go", lic:"Apache-2.0", repo:"prometheus/prometheus" },

  { name:"Grafana",   cat:"host",
    desc:"开源可视化仪表盘，数据源接一大片。",
    intro:"Grafana 是开源的数据可视化与仪表盘软件，Prometheus、MySQL、Elasticsearch 等多种数据源都能连，交互式仪表盘搭起来顺手，告警与标注也有。它和 Prometheus 搭配是常见的开源监控方案，插件和社区仪表盘模板都多。",
    features:[
      "指标、日志、链路，多种数据源都能连",
      "可视化类型多：时序图、热力图、地理、表格",
      "仪表盘可交互，变量、下钻支持",
      "告警与标注都有",
      "插件多，社区仪表盘模板随手可取",
      "多租户、权限管理，跨平台"
    ],
    tags:["可视化","仪表盘","监控"], lang:"TypeScript", lic:"AGPL-3.0", repo:"grafana/grafana" },

  { name:"Restic",    cat:"host",
    desc:"加密去重增量备份，云端本地后端都收。",
    intro:"Restic 做加密、去重、增量的备份：数据压缩加密去重之后，S3、GCS、B2、SFTP、本地等多种后端都能存。增量备份省时省空间，命令行友好，快照能对比、能恢复。个人和企业备份数据，选它的不少。",
    features:[
      "备份加密、去重、走增量",
      "后端多：S3、GCS、B2、SFTP、本地",
      "压缩加加密，数据稳妥",
      "命令行友好，快照可管理可对比",
      "定时备份、保留策略支持",
      "跨平台，单二进制"
    ],
    tags:["备份","加密","云存储"], lang:"Go", lic:"BSD-2-Clause", repo:"restic/restic" },

  { name:"Uptime Kuma", cat:"host",
    desc:"自托管站点监控，状态页加多渠道告警。",
    intro:"Uptime Kuma 是易用的自托管在线监控工具。HTTP、TCP、Ping、关键字、SSL 证书这些监控方式都支持，告警走邮件、Telegram、Slack 等渠道实时发出，状态页做得好看。个人和团队盯自己的服务，用它省事。",
    features:[
      "监控类型多：HTTP、TCP、Ping、关键字、SSL",
      "通知渠道多：邮件、Telegram、Slack、webhook",
      "状态页美观，可公开可私有",
      "自托管，Docker 一键部署",
      "历史可用性和响应时间都有统计",
      "多用户、权限管理，跨平台"
    ],
    tags:["监控","在线状态","自托管"], lang:"TypeScript", lic:"MIT", repo:"louislam/uptime-kuma" },
  { name:"Joplin", cat:"prod",
    desc:"开源笔记与待办应用，端到端加密同步，全平台。",
    intro:"Joplin 是开源的笔记与任务管理应用，Windows、macOS、Linux、iOS、Android 全平台覆盖。笔记、待办、标签、笔记本组织成体系，Markdown 和富文本都支持。同步走端到端加密，数据放在自己的服务器或网盘里，平台看不到明文。",
    features:[
      "桌面、手机、网页一套笔记体系，全端覆盖",
      "端到端加密同步，数据存自己的 Nextcloud / WebDAV / Dropbox",
      "笔记本、标签、待办多层组织，笔记本可嵌套",
      "Markdown 与富文本双写，代码块、表格、任务列表原生支持",
      "Evernote、Notion 等主流笔记应用的数据能导入",
      "开源免费，社区活跃，插件可扩展"
    ],
    tags:["笔记","加密","跨平台"], lang:"TypeScript", lic:"GPL-3.0", repo:"laurent22/joplin" },
  { name:"Bitwarden", cat:"net",
    desc:"开源密码管理器，服务器可自托管，全平台同步。",
    intro:"Bitwarden 是开源的密码管理方案，客户端全平台覆盖，服务器可以自己托管。密码、SSH 密钥、支付卡、安全笔记集中管，主密码加端到端加密保护，不必绑在任何一家云厂商上。",
    features:[
      "服务器可自托管，密码库数据完全在自己手里",
      "客户端加密后才上传，服务器只见密文",
      "桌面、浏览器、手机、命令行客户端都有，还提供 API",
      "强密码生成、表单自动填充，SSH 密钥和支付卡也能管",
      "团队共享集合、权限控制，团队密钥管理够用",
      "开源免费，社区维护的 Vaultwarden 更轻量好部署"
    ],
    tags:["密码管理","安全","自托管"], lang:"TypeScript", lic:"GPL-3.0", repo:"bitwarden/server" },
  { name:"VLC", cat:"media",
    desc:"开源媒体播放器，常见音视频格式基本都能直接播。",
    intro:"VLC（VideoLAN Client）是最出名的开源媒体播放器，Windows、macOS、Linux、Android、iOS 都有版本。绝大多数音视频格式的解码器内置，文件、光盘、网络串流都能播，顺手还能做格式转换。免费、无广告、无追踪，跨平台播放用它的人最多。",
    features:[
      "解码器内置，常见音视频格式直接播，不用装解码包",
      "本地文件、CD/DVD/蓝光、网络串流、直播源都能播",
      "桌面、手机、电视（Android TV），全端覆盖",
      "媒体库、播放列表、字幕加载都有",
      "附带格式转换，媒体能转成通用格式",
      "无广告、无追踪，完全开源免费"
    ],
    tags:["播放器","媒体","跨平台"], lang:"C", lic:"GPL-2.0", repo:"videolan/vlc" },
  { name:"mpv", cat:"media",
    desc:"命令行驱动的高性能播放器，画质好、占用低。",
    intro:"mpv 是命令行驱动的高性能媒体播放器，画面质量好、资源占用低。界面不花哨，行为全靠配置文件和快捷键控制，但播放体验调得很细：软解硬解、画质增强、HDR，都能精细校。进阶玩家偏爱它。",
    features:[
      "画质强项：HDR、色调映射、各类滤镜与画质增强",
      "硬解全面：NVDEC、VAAPI、VideoToolbox 都支持",
      "一个配置文件定义全部行为，定制空间大",
      "占用低，老机器播高清视频也流畅",
      "跨平台，命令行、终端、图形界面都有",
      "Lua / JavaScript 脚本可扩功能"
    ],
    tags:["播放器","命令行","画质"], lang:"C", lic:"GPL-2.0", repo:"mpv-player/mpv" },
  { name:"Jellyfin", cat:"host",
    desc:"开源家庭媒体服务器，自建一套流媒体。",
    intro:"Jellyfin 是开源的家庭媒体服务器，把本地的电影、剧集、音乐、照片整理成串流服务，浏览器和电视盒子都能访问。没有订阅费、没有广告、不收集数据，界面和体验对标商业流媒体。折腾党自建影音库，多半就是它。",
    features:[
      "媒体元数据自动抓取，海报、简介、演员信息补齐",
      "实时转码，手机 / 电视 / 网页都能流畅播",
      "多用户、播放进度、续播推荐，体验对标 Netflix",
      "无订阅费、无广告，完全自托管，数据不出家门",
      "Android TV、Apple TV、Fire TV、Roku 等大屏端支持",
      "开源免费，社区插件多"
    ],
    tags:["媒体服务器","自托管","影音库"], lang:"C#", lic:"GPL-3.0", repo:"jellyfin/jellyfin" },
  { name:"Nextcloud", cat:"host",
    desc:"自托管网盘与协作平台，Google Drive 的开源替代。",
    intro:"Nextcloud 是自托管的网盘与协作套件，相当于自己搭一套 Google Drive：文件存储、共享、实时协作编辑、日历、通讯录、任务都有，应用市场还能继续加装。数据完全在自己服务器上，隐私敏感的团队和个人自建云盘多用它。",
    features:[
      "文件存在自己服务器上，数据自主可控",
      "桌面、手机、网页、WebDAV，多端同步共享",
      "实时协作编辑，接 OnlyOffice / Collabora",
      "日历、通讯录、任务、便签，办公套件齐全",
      "可选端到端加密，敏感文件加一层保护",
      "应用市场扩展多，按需加装"
    ],
    tags:["网盘","自托管","协作"], lang:"PHP", lic:"AGPL-3.0", repo:"nextcloud/server" },
  { name:"DBeaver", cat:"dev",
    desc:"开源通用数据库客户端，几十种数据库都能连。",
    intro:"DBeaver 是开源的跨平台数据库管理工具，一个客户端连 MySQL、PostgreSQL、Oracle、SQL Server、SQLite、ClickHouse 等几十种数据库。SQL 编辑器、数据浏览、ER 图、导入导出、数据同步都在，DBA 和开发者的通用工作台。",
    features:[
      "关系型、NoSQL、OLAP，几十种数据库都能连",
      "SQL 编辑器完整：语法高亮、自动补全、执行计划",
      "数据浏览和编辑图形化，表结构直接改",
      "ER 图可视化，复杂数据模型看得清",
      "数据导入导出、跨库同步都支持",
      "跨平台开源免费，企业版可商用"
    ],
    tags:["数据库","DBA","SQL"], lang:"Java", lic:"Apache-2.0", repo:"dbeaver/dbeaver" },
  { name:"Wireshark", cat:"net",
    desc:"业界标准的网络抓包分析器，逐包排查问题。",
    intro:"Wireshark 是业界标准的网络协议分析器，实时捕获网络流量，逐包解码上千种协议。排查网络故障、分析协议行为、做安全审计，它把看不见的流量变成看得懂的包序列，网络和安全工程师基本人手一个。",
    features:[
      "实时抓包，上千种协议深度解码",
      "过滤器好用：按协议、地址、内容快速筛",
      "流重组、时序分析，定位网络问题",
      "Windows、macOS、Linux 都有版本",
      "pcap 文件可离线分析，历史流量能复盘",
      "开源免费，协议解析可用插件扩"
    ],
    tags:["抓包","网络分析","安全"], lang:"C", lic:"GPL-2.0", repo:"wireshark/wireshark" },
  { name:"OPNsense", cat:"net",
    desc:"FreeBSD 上的开源防火墙与路由器，网络边界防护。",
    intro:"OPNsense 是基于 FreeBSD 的开源防火墙与路由器系统，防火墙规则、NAT、VPN、流量整形、入侵检测这些网络防护能力给得全。企业级边界安全开源化了，自建机房、家庭网络、边缘节点做入口防护和流量管控都对口。",
    features:[
      "状态化防火墙规则，访问控制做得细",
      "VPN 内置：WireGuard、OpenVPN、IPsec，远程接入安全",
      "流量整形与 QoS，带宽分配、限速都能设",
      "IDS/IPS 入侵检测与预防，威胁实时告警",
      "负载均衡与高可用（HA）部署支持",
      "底座是 FreeBSD，稳定，社区活跃"
    ],
    tags:["防火墙","路由器","网络防护"], lang:"PHP", lic:"MIT", repo:"opnsense/core" },
  { name:"Bruno", cat:"dev",
    desc:"开源 API 测试客户端，Git 友好，Postman 的替代。",
    intro:"Bruno 是开源的 API 测试与调试客户端，定位 Postman 的开源替代。它最大的特点是 Git 友好：请求、集合、环境配置全是纯文本文件，直接放进 Git 仓库做版本管理和团队协作，SaaS 锁定就此摆脱。开发者本地调 API，多了个新选择。",
    features:[
      "集合管理齐活：请求、环境变量、前置/后置脚本都有",
      "请求与配置全是文本文件，版本管理直接进 Git",
      "REST、GraphQL、WebSocket、gRPC 多种协议支持",
      "离线优先：无账号、无云锁定，数据存本地",
      "cURL 导入导出支持，Postman 集合兼容",
      "跨平台桌面客户端，开源免费"
    ],
    tags:["API测试","Postman","开发者工具"], lang:"TypeScript", lic:"MIT", repo:"usebruno/bruno" },
  { name:"Metabase", cat:"ai",
    desc:"开源 BI 平台，不懂 SQL 的业务人员也能自助查数。",
    intro:"Metabase 是开源的商业智能与数据可视化平台，不懂 SQL 的业务人员也能自助查数据库、拖拽做出图表和仪表盘。它能连各类数据库，支持自然语言提问、预定义问题、权限管控，中小团队自建数据分析平台，用它性价比高。",
    features:[
      "拖拽建图，不写 SQL 也能出报表和仪表盘",
      "MySQL、PostgreSQL、ClickHouse 等主流数据源能连",
      "自然语言提问，业务人员自助取数",
      "预定义问题加定时报告，分析结果主动推送",
      "细粒度权限加行级过滤，数据可见范围可控",
      "开源自托管，没有席位费，社区活跃"
    ],
    tags:["数据可视化","BI","自助分析"], lang:"Clojure", lic:"AGPL-3.0", repo:"metabase/metabase" },
  { name:"Stable Diffusion WebUI", cat:"ai",
    desc:"Stable Diffusion 的图形化文生图界面，本地 AI 绘画主力。",
    intro:"Stable Diffusion WebUI 围绕 Stable Diffusion 模型构建，做图形化的文生图和图生图。提示词、负向提示词、采样器、分辨率、LoRA、ControlNet，创作控制项给得完整，AI 绘画的门槛从命令行降到拖拽可用。本地跑 AI 绘画，它算是事实上的标准入口。",
    features:[
      "文生图、图生图，靠提示词出图",
      "采样器、步数、CFG、分辨率、种子，参数全可调",
      "LoRA 与 ControlNet，风格和构图精确控制",
      "ADetailer、Regional Prompt 等扩展多，能力一直在加",
      "本地运行，模型和数据不出机器",
      "跨平台，社区教程与模型资源多"
    ],
    tags:["AI绘画","文生图","Stable Diffusion"], lang:"Python", lic:"GPL-3.0", repo:"AUTOMATIC1111/stable-diffusion-webui" },

  { name:"Git",     cat:"dev",
    desc:"分布式版本控制，软件协作的事实标准。",
    intro:"Git 是 Linus Torvalds 为管理 Linux 内核创建的分布式版本控制系统。版本历史存在本地，克隆、分支、合并延迟极低，如今开源项目和团队协作的底层基本都是它。从提交、回滚到复杂合并，Git 给出一整套精确高效的版本管理原语。",
    features:[
      "分布式：每个本地仓库都是完整副本，离线也能提交回溯",
      "分支轻量，创建、切换、合并毫秒级，鼓励多开分支",
      "合并与 rebase 能力强，复杂协作历史处理得了",
      "暂存区让你精确控制每次提交的内容",
      "钩子、子模块、稀疏检出，高级能力都有",
      "GPL-2.0 开源，跨平台，围着它的工具多"
    ],
    tags:["版本控制","VCS","CLI"], lang:"C", lic:"GPL-2.0", repo:"git/git" },

  { name:"Python",  cat:"dev",
    desc:"通用编程语言，语法好读，脚本到 AI 都能写。",
    intro:"Python 靠可读性出名，是 Guido van Rossum 创造的语言。语法接近自然语言，上手不难，标准库和第三方包都很厚。Web、自动化、数据分析、机器学习里到处是它，AI 时代最热闹的语言也是它。",
    features:[
      "语法简洁，缩进就是结构，上手快",
      "标准库覆盖文件、网络、并发、系统操作",
      "第三方包多，pip 一键装数十万个",
      "解释型、动态类型，写原型和脚本很快",
      "面向对象、函数式、过程式都支持",
      "开源（PSF 许可），跨平台，社区活跃"
    ],
    tags:["编程语言","解释器","AI"], lang:"C", lic:"PSF", repo:"python/cpython" },

  { name:"Node.js", cat:"dev",
    desc:"V8 驱动的 JavaScript 运行时，JS 能跑服务器了。",
    intro:"Node.js 把 JavaScript 带到服务器端，内核是 Chrome 的 V8 引擎。事件驱动、非阻塞 I/O，单线程也能扛大量并发连接。前后端用同一门语言，npm 这个全球最大包生态也从它长出来，全栈开发和现代后端绕不开它。",
    features:[
      "事件循环加非阻塞 I/O，单线程扛高并发",
      "前后端共用 JavaScript",
      "npm 是全球最大的包仓库",
      "Express、Fastify、Koa 等服务器框架都成熟",
      "写 CLI 和工具链也顺手",
      "开源（MIT），跨平台，性能一直在优化"
    ],
    tags:["运行时","JavaScript","后端"], lang:"C++", lic:"MIT", repo:"nodejs/node" },

  { name:"npm",     cat:"dev",
    desc:"Node.js 自带包管理器，全球最大软件注册表。",
    intro:"npm 是 Node.js 的默认包管理器，也是全球最大的开源软件注册表，收着几百万个包。依赖解析、版本锁定、脚本编排都归它管，JavaScript 开发从手写一切变成按需安装。package.json 加 scripts 这套机制，如今就是前端工程的标配配置。",
    features:[
      "全球最大的包注册表，可复用包几百万",
      "语义化版本，依赖树自动解析",
      "package-lock.json 锁死版本，构建可复现",
      "scripts 编排 install、build、test，一条命令",
      "workspaces 工作区能管大型 monorepo",
      "开源（ISC），跨平台，和 CI/CD 配合深"
    ],
    tags:["包管理","JavaScript","CLI"], lang:"JavaScript", lic:"ISC", repo:"npm/cli" },

  { name:"Rust",    cat:"dev",
    desc:"系统级语言，内存安全和性能都过硬。",
    intro:"Rust 盯着内存安全和并发这两件事，Mozilla 发起，现在归 Rust 基金会。所有权加借用检查在编译期就掐掉空指针和数据竞争，不用垃圾回收也有 C++ 级性能。CLI 工具、WebAssembly、操作系统内核里，用它的项目越来越多。",
    features:[
      "所有权系统编译期管内存，无 GC、无空指针",
      "零成本抽象，高级语法不拖运行时后腿",
      "fearless concurrency，类型系统杜绝数据竞争",
      "Cargo 管构建和依赖，省心",
      "宏系统和 trait 泛型玩得开",
      "开源（MIT/Apache-2.0），跨平台，连年当选最爱语言"
    ],
    tags:["编程语言","系统编程","安全"], lang:"Rust", lic:"MIT OR Apache-2.0", repo:"rust-lang/rust" },

  { name:"Go",      cat:"dev",
    desc:"谷歌出品，简单高效，云原生时代的基石。",
    intro:"Go（Golang）是谷歌三人组设计的语言，图的就是简单、快。垃圾回收内置，并发靠 goroutine 加 channel，编译快，产物就一个二进制，扔哪台机器都能跑。Docker、Kubernetes 这批云原生基础设施多是 Go 写的，后端和基础设施工具它早就是主流选项。",
    features:[
      "goroutine 加 channel，并发写得轻",
      "编译快、二进制小，没有运行时依赖，部署省事",
      "语法极简，学习曲线平",
      "网络、并发、测试的标准库都够用",
      "go mod 管依赖，构建可复现",
      "开源（BSD-3-Clause），云原生生态的核心"
    ],
    tags:["编程语言","云原生","并发"], lang:"Go", lic:"BSD-3-Clause", repo:"golang/go" },

  { name:"PostgreSQL", cat:"dev",
    desc:"老牌开源关系数据库，守标准、够可靠。",
    intro:"PostgreSQL 做了三十多年，是开源对象关系数据库，出了名的严格守 SQL 标准、功能全、稳。复杂查询、JSON、全文检索、地理信息、自定义类型和扩展都支持，正经生产系统常把它当首选。MVCC 加 WAL，高并发下数据照样一致。",
    features:[
      "SQL 标准跟得严，功能完整",
      "PostGIS、pg_trgm、逻辑复制这些扩展随便装",
      "JSON / JSONB 玩得转，当文档库使也行",
      "MVCC 管并发，高并发下数据一致",
      "复制、分区、全文检索都很成熟",
      "开源（PostgreSQL 许可），跨平台，企业级靠得住"
    ],
    tags:["数据库","SQL","关系型"], lang:"C", lic:"PostgreSQL", repo:"postgres/postgres" },

  { name:"MySQL",   cat:"dev",
    desc:"部署量最大的开源关系数据库，Web 后端基石。",
    intro:"MySQL 全球部署量最大，最早是瑞典 MySQL AB 做的，后来归了 Oracle。性能、易用、配套成熟是它的标签，LAMP 架构里它是核心，养着海量 Web 应用。InnoDB 引擎管事务和行级锁，配上主从复制、分库分表，规模能做很大。",
    features:[
      "InnoDB 引擎带事务、行级锁、崩溃恢复",
      "主从复制和高可用方案成熟",
      "存储引擎可以换着选",
      "工具链大，文档齐全",
      "索引、查询缓存、分区，性能手段多",
      "开源（GPL-2.0），跨平台，社区大"
    ],
    tags:["数据库","SQL","关系型"], lang:"C++", lic:"GPL-2.0", repo:"mysql/mysql-server" },

  { name:"Redis",   cat:"dev",
    desc:"内存键值存储，做缓存、存会话常选它。",
    intro:"Redis 是开源的内存数据结构存储，缓存、消息队列、会话存储都用它。读写快，数据结构多——字符串、列表、哈希、集合、有序集合——还能持久化。原子操作和发布订阅一配合，做实时系统、限流、排行榜很顺手。",
    features:[
      "数据放内存里，读写非常快",
      "String、List、Hash、Set、ZSet 结构齐全",
      "原子操作加 Lua 脚本，并发安全有保障",
      "持久化两条路：RDB 快照、AOF 日志",
      "发布订阅和 Stream 消息队列都内置",
      "开源（BSD-3-Clause/SSPL），跨平台，用得地方多"
    ],
    tags:["缓存","键值","内存"], lang:"C", lic:"BSD-3-Clause", repo:"redis/redis" },

  { name:"MongoDB", cat:"dev",
    desc:"文档数据库，schema 灵活，能水平扩。",
    intro:"MongoDB 是开源文档数据库，数据按 BSON 存，长得像 JSON，schema 不用预先定，迭代快的项目合适用。水平扩展靠自动分片，查询能力灵活，是 NoSQL 阵营的代表作，Web 和移动应用存半结构化数据常找它。",
    features:[
      "BSON 存文档，schema 想改就改",
      "自动分片做水平扩展，数据量大也撑得住",
      "查询和聚合管道功能多",
      "多文档事务，一致性有保障",
      "副本集自带高可用，故障自动转移",
      "开源（SSPL-1.0），跨平台，配套成熟"
    ],
    tags:["数据库","NoSQL","文档型"], lang:"C++", lic:"SSPL-1.0", repo:"mongodb/mongo" },

  { name:"SQLite",  cat:"dev",
    desc:"嵌入式关系数据库，一个文件就是一个库。",
    intro:"SQLite 零配置，整个数据库就是一个文件，不用拉起服务进程。小、快、稳，手机、浏览器、操作系统里到处埋着它。标准 SQL 支持，事务完整，轻量应用和本地存储，不少人直接拿它当默认选项。",
    features:[
      "一个文件即数据库，没有服务进程",
      "体积小，嵌进应用就行",
      "事务完整，ACID 保证",
      "标准 SQL，兼容性好",
      "内存映射加优化器，速度快",
      "公有领域，跨平台，装机量数十亿设备"
    ],
    tags:["数据库","嵌入式","SQL"], lang:"C", lic:"Public Domain", repo:"sqlite/sqlite" },

  { name:"Jupyter Notebook", cat:"dev",
    desc:"交互式计算笔记本，数据科学的标准工作台。",
    intro:"Jupyter Notebook 是网页里的交互式计算环境，代码、文字、公式、图表写在一页，一格一格跑。数据科学和机器学习的教学、研究基本都认它，Python、R、Julia 等几十种语言都有内核。配上可视化库，探数据、验原型很合适。",
    features:[
      "逐格运行，结果当场出",
      "图表、表格、LaTeX、Markdown 混着排",
      "Python、R、Julia 等几十种语言内核",
      "和数据科学库配合紧密",
      "能导出 HTML、PDF、幻灯片",
      "开源（BSD-3-Clause），跨平台，社区大"
    ],
    tags:["数据科学","笔记本","交互式"], lang:"Python", lic:"BSD-3-Clause", repo:"jupyter/notebook" },

  { name:"Vite",    cat:"dev",
    desc:"前端构建工具，开发时热更新是秒级的。",
    intro:"Vite 是 Vue 作者做的新一代前端构建工具。开发时直接用浏览器原生 ES 模块，不预打包，冷启动毫秒级，改代码即时热更新；生产环境交给 Rollup 优化打包。React、Vue、Svelte 项目用它的很多。",
    features:[
      "开发时走原生 ESM，冷启动毫秒级",
      "HMR 热替换，改代码秒级生效",
      "生产用 Rollup 打包，产物经过优化",
      "TypeScript、JSX、CSS 预处理内置",
      "官方和社区插件都不少",
      "开源（MIT），跨平台，速度快"
    ],
    tags:["构建工具","前端","打包"], lang:"TypeScript", lic:"MIT", repo:"vitejs/vite" },

  { name:"Webpack", cat:"dev",
    desc:"模块打包器，前端工程的老牌底座。",
    intro:"Webpack 是静态模块打包器，把 JS、CSS、图片、字体都当模块，解析成模块图再打包，产物浏览器直接能跑。插件和 loader 生态很大，前端的构建需求基本都能接住，不少大型前端项目底层跑的就是它。",
    features:[
      "什么资源都能进模块图当模块打包",
      "loader 和插件多到挑花眼",
      "代码分割、懒加载、Tree Shaking 全支持",
      "HMR 热替换，开发不卡壳",
      "配置够灵活，复杂工程扛得住",
      "开源（MIT），跨平台，生态成熟稳定"
    ],
    tags:["构建工具","前端","打包"], lang:"JavaScript", lic:"MIT", repo:"webpack/webpack" },

  { name:"Jest",    cat:"dev",
    desc:"Facebook 的 JavaScript 测试框架，装完就能写测试。",
    intro:"Jest 是 Facebook 开源的 JavaScript 测试框架，主打零配置。断言、mock、快照测试都是内置，API 默认像 Jasmine。跑得快，模块之间隔离干净，React 和 Node.js 项目里它是最常见的测试方案之一。",
    features:[
      "零配置，装完直接写测试",
      "mock、spy、快照测试内置",
      "并行跑，速度不慢",
      "模块隔离，测试互不打扰",
      "跟 React、React Testing Library 配合深",
      "开源（MIT），跨平台，社区大"
    ],
    tags:["测试","JavaScript","单元测试"], lang:"JavaScript", lic:"MIT", repo:"jestjs/jest" },

  { name:"Playwright", cat:"dev",
    desc:"微软的端到端浏览器自动化框架。",
    intro:"Playwright 是微软开源的浏览器自动化与 E2E 测试框架，Chromium、Firefox、WebKit 三大引擎都支持。稳、快、跨浏览器，自动等待、网络拦截、多上下文并行都是内置能力，E2E 测试那种脆弱易碎的毛病它治了不少。",
    features:[
      "一套代码跑 Chromium、Firefox、WebKit",
      "自动等待，不用 sleep，测试稳",
      "网络拦截加 mock，隔离干净",
      "多浏览器上下文并行，跑得快",
      "断言和 Trace 调试好用",
      "开源（Apache-2.0），跨平台，企业够用"
    ],
    tags:["测试","E2E","浏览器自动化"], lang:"TypeScript", lic:"Apache-2.0", repo:"microsoft/playwright" },

  { name:"TypeScript", cat:"dev",
    desc:"JS 超集，静态类型托住大型项目。",
    intro:"TypeScript 是微软给 JavaScript 加的一层静态类型。编译期就能抓出不少错误，类型推断和智能提示跟手，大型前端和 Node.js 项目的维护成本明显降。编译产物就是普通 JS，现有生态照用不误。",
    features:[
      "编译期抓错误，运行时 bug 少一截",
      "类型推断强，样板代码省不少",
      "跟 JavaScript 完全兼容，可以渐进采用",
      "编辑器的提示和重构好用",
      "能编译到 ES5/ES6，老环境也吃得下",
      "开源（Apache-2.0），跨平台，已是行业标准"
    ],
    tags:["编程语言","类型","JavaScript"], lang:"TypeScript", lic:"Apache-2.0", repo:"microsoft/TypeScript" },

  { name:"GraphQL", cat:"dev",
    desc:"API 查询语言，客户端要什么字段拿什么。",
    intro:"GraphQL 是 Facebook 开源的 API 查询语言与运行时。客户端把要哪些字段写清楚，服务端就只回这些，REST 那种过度获取、请求不足的问题没了。强类型 schema、自省能力、单端点设计，API 演进和前后端协作顺不少。",
    features:[
      "客户端精确取数，不多拿也不少拿",
      "强类型 schema，前后端契约清楚",
      "自省能力顺带生成交互式文档",
      "单端点，HTTP 请求数降下来",
      "Dataloader 数据加载器治 N+1",
      "开源（MIT），跨平台，配套成熟"
    ],
    tags:["API","查询语言","后端"], lang:"JavaScript", lic:"MIT", repo:"graphql/graphql-js" },

  { name:"Vim",     cat:"dev",
    desc:"经典模态编辑器，键盘流效率标杆。",
    intro:"Vim 1991 年问世，是 vi 的增强版，模态编辑的经典。操作范式是手指不离主键区，配上宏、插件和脚本，成了无数工程师的效率工具。删除、复制、替换这类命令走“动词+对象”的组合，用熟了很快。",
    features:[
      "正常、插入、视觉模式，全靠键盘",
      "文本对象加宏，批量操作快",
      "插件成熟，可定制空间大",
      "轻，终端里飞快，SSH 远程改文件的利器",
      "脚本和配置生态完善",
      "开源（Vim 许可），跨平台，年头久"
    ],
    tags:["编辑器","TUI","模态"], lang:"C", lic:"Vim", repo:"vim/vim" },

  { name:"Emacs",   cat:"dev",
    desc:"可扩展编辑器，号称能编程的操作系统。",
    intro:"Emacs 从 1976 年活到今天，内置 Emacs Lisp，插件和扩展都能自己写。它更像可编程的工作环境：日历、邮件、终端、org 笔记都在里面。认“一切皆可扩展”的用户，Emacs 是独一份。",
    features:[
      "用 Emacs Lisp 扩展编辑器本身",
      "org-mode 把笔记、任务、日程串起来",
      "终端、邮件、日历、版本控制都内置",
      "宏和自定义强，工作流全走键盘",
      "插件多，可塑性大",
      "开源（GPL-3.0），跨平台，历史悠久"
    ],
    tags:["编辑器","可编程","Lisp"], lang:"C", lic:"GPL-3.0", repo:"emacs/emacs" },

  { name:"Docker Compose", cat:"dev",
    desc:"一个 YAML 定义并跑起多容器应用。",
    intro:"Docker Compose 用一个 YAML 文件描述一组互相关联的容器——web、db、redis——然后一条命令整套起来。服务间网络、依赖顺序、环境变量它都处理好了。本地开发、演示环境、CI 里搭多服务栈，标配就是它，多容器编排的门槛因此低了不少。",
    features:[
      "YAML 定义多服务，一条命令起一整套",
      "网络自动建，服务按名字互联",
      "依赖顺序和健康检查都管",
      "环境变量、卷挂载，配置灵活",
      "profiles 可以按需开服务",
      "开源（Apache-2.0），跨平台，用得普遍"
    ],
    tags:["容器","编排","开发环境"], lang:"Go", lic:"Apache-2.0", repo:"docker/compose" },

  { name:"Jenkins",  cat:"dev",
    desc:"老牌 CI/CD 服务器，插件多到数不过来。",
    intro:"Jenkins 是老牌开源持续集成/持续交付服务器，Java 写的。插件生态是招牌，数千个插件盖住构建、测试、部署、通知各环节。流水线支持 Pipeline as Code，CI/CD 流程能用声明式语法写。不少企业的自动化交付就是围着它搭的。",
    features:[
      "插件生态庞大，能干的活多",
      "Pipeline as Code，流水线写成声明式",
      "平台和语言基本都能构建",
      "定时任务、触发器、多节点调度",
      "权限、凭据、审计，企业要求接得住",
      "开源（MIT），跨平台，年头久"
    ],
    tags:["CI/CD","自动化","构建"], lang:"Java", lic:"MIT", repo:"jenkinsci/jenkins" },

  { name:"GitLab CE", cat:"dev",
    desc:"DevOps 一体化平台，从代码托管管到部署。",
    intro:"GitLab 把代码托管、CI/CD、代码评审、问题跟踪、制品仓库、容器镜像、监控装进一个产品。CE 是社区版，开源可用。.gitlab-ci.yml 让 CI/CD 配置即代码，不少团队做迁移时落脚的就是这里。",
    features:[
      "代码、CI/CD、问题、制品、镜像，一个产品包办",
      ".gitlab-ci.yml 写 CI/CD，配置即代码",
      "代码评审和合并请求内置",
      "容器镜像、包注册表都有",
      "权限、分支保护、审计，企业能力齐",
      "开源（MIT，CE 版），跨平台，功能完整"
    ],
    tags:["DevOps","代码托管","CI/CD"], lang:"Ruby", lic:"MIT", repo:"", official:"https://gitlab.com/gitlab-org/gitlab"},

  { name:"Gradle",  cat:"dev",
    desc:"Java/Android 构建工具，Kotlin DSL 顺手。",
    intro:"Gradle 为 Java 设计，如今是 Android 应用的官方构建系统。脚本走 Groovy 或 Kotlin DSL，高度可定制；增量构建加构建缓存，大项目编译也不慢。依赖管理和多项目构建这两手，让它成了 JVM 生态的构建标杆。",
    features:[
      "构建脚本用 Groovy / Kotlin DSL，灵活",
      "增量构建加缓存，速度上得去",
      "多项目构建，monorepo 友好",
      "依赖管理和冲突处理周全",
      "Android 官方指定构建工具",
      "开源（Apache-2.0），跨平台，生态成熟"
    ],
    tags:["构建工具","JVM","Android"], lang:"Kotlin", lic:"Apache-2.0", repo:"gradle/gradle" },

  { name:"Maven",   cat:"dev",
    desc:"Java 构建与依赖管理，约定优于配置。",
    intro:"Maven 是 Apache 旗下的 Java 构建和依赖管理工具，路子是约定优于配置。pom.xml 描述项目和依赖，依赖传递、仓库解析、编译测试打包这套生命周期它自动管。中央仓库是 Java 包最常见的来路，包管理这块它是老牌默认选择，无数 Java 项目建在它上面。",
    features:[
      "目录结构和生命周期都按约定走",
      "pom.xml 声明依赖，传递依赖自动解析",
      "Maven 中央仓库，全球最大 Java 包仓库",
      "compile、test、package、install 一套生命周期",
      "多模块项目也能构建",
      "开源（Apache-2.0），跨平台，Java 生态标准"
    ],
    tags:["构建工具","依赖管理","Java"], lang:"Java", lic:"Apache-2.0", repo:"apache/maven" },

  { name:"Poetry",  cat:"dev",
    desc:"Python 包与依赖管理，poetry.lock 保可复现。",
    intro:"Poetry 把项目管理、虚拟环境、依赖锁定装进一个工具。依赖写在 pyproject.toml，poetry.lock 锁死精确版本，换台机器构建结果一样。Python 项目的依赖管理，从手动折腾缩成了一条命令。",
    features:[
      "依赖写在 pyproject.toml，标准格式",
      "poetry.lock 锁精确版本，构建可复现",
      "虚拟环境它自动管",
      "依赖解析聪明，冲突会处理",
      "打包发 PyPI 一条命令",
      "开源（MIT），跨平台，Python 社区主流"
    ],
    tags:["包管理","Python","依赖"], lang:"Python", lic:"MIT", repo:"python-poetry/poetry" },

  { name:"Pandoc",  cat:"dev",
    desc:"文档转换器，Markdown 变 PDF、DOCX 都行。",
    intro:"Pandoc 管文档格式转换，号称通用标记语言工具。Markdown、HTML、reStructuredText、LaTeX 等几十种输入，PDF、DOCX、EPUB、幻灯片等输出。学术写作、技术文档、电子书制作常绕不开它，模板和 CSS 能自定义。",
    features:[
      "Markdown、HTML、LaTeX 等几十种输入格式",
      "PDF、DOCX、EPUB、HTML、幻灯片都能出",
      "模板、CSS、参考文献可自定义",
      "数学公式、交叉引用、脚注支持",
      "能批量转，适合学术和文档流水线",
      "开源（GPL-2.0），跨平台，能做的事多"
    ],
    tags:["文档","转换","Markdown"], lang:"Haskell", lic:"GPL-2.0", repo:"jgm/pandoc" },

  { name:"Helix",   cat:"dev",
    desc:"现代模态编辑器，LSP 和 Tree-sitter 内置。",
    intro:"Helix 用 Rust 写，模态编辑器，设计思路是装好就能用、基本不用配置。LSP（语言服务器协议）和 Tree-sitter 语法高亮内置，不必像 Vim/Neovim 那样先装一堆插件，现代编辑体验直接就有。键位直观，新一代终端编辑器的代表。",
    features:[
      "内置 LSP 加 Tree-sitter，装完就用",
      "不折腾配置也有现代编辑体验",
      "键位直观，模态操作快",
      "Rust 写的，性能不差",
      "编码和主题内置多种",
      "开源（MPL-2.0），跨平台，社区活跃"
    ],
    tags:["编辑器","TUI","模态"], lang:"Rust", lic:"MPL-2.0", repo:"helix-editor/helix" },

  { name:"Zsh",     cat:"dev",
    desc:"增强型 Unix shell，Oh-My-Zsh 生态繁荣。",
    intro:"Zsh 兼容 Bourne shell 和 C shell 的写法，是不少开发者的默认 shell。补全、通配符、目录跳转、主题和插件系统是它的长处。套上 Oh-My-Zsh 和一堆插件，交互体验明显好过传统 Bash，想提终端效率的人常换过来。",
    features:[
      "补全和通配符强，Bash 比不了",
      "auto_cd 目录跳转，历史可搜",
      "主题、插件走 Oh-My-Zsh",
      "数组、关联数组这些高级特性有",
      "Bash 脚本兼容，能渐进迁",
      "开源（MIT），跨平台，社区活跃"
    ],
    tags:["Shell","终端","Unix"], lang:"C", lic:"MIT", repo:"zsh-users/zsh" },

  { name:"Bash",    cat:"dev",
    desc:"Unix 事实标准 shell，自动化脚本基石。",
    intro:"Bash 全称 Bourne-Again Shell，是 Unix 和 Linux 的事实标准，系统里基本预装。写自动化脚本、管道处理、系统管理都靠它。管道、重定向、条件判断、函数这几样，撑起 Unix 自动化的核心范式，工程师绕不开的一课。",
    features:[
      "事实标准，系统基本都预装",
      "管道加重定向，命令能搭着用",
      "条件、循环、函数、数组齐活",
      "内建命令多，外部工具接得顺",
      "自动化脚本的老底座",
      "开源（GPL-3.0），跨平台，历史久"
    ],
    tags:["Shell","终端","脚本"], lang:"C", lic:"GPL-3.0", repo:"", official:"https://www.gnu.org/software/bash/" },

  { name:"Make",    cat:"dev",
    desc:"经典构建工具，Makefile 写依赖和目标。",
    intro:"Make 是 Unix 最古老的构建工具之一，用 Makefile 描述文件依赖和构建规则。目标比依赖新才重建，增量编译因此快。它的依赖图思路影响了后来一堆构建工具，C/C++ 项目到今天还大量用 Makefile。",
    features:[
      "依赖图驱动，需要时才重建",
      "Makefile 声明目标和规则，不啰嗦",
      "变量、函数、条件都有，构建逻辑灵活",
      "make -j 并行构建",
      "构建工具思想的源头之一",
      "开源（GPLv3），跨平台，年头久"
    ],
    tags:["构建工具","Unix","Makefile"], lang:"C", lic:"GPL-3.0", repo:"make", official:"https://www.gnu.org/software/make/" },

  { name:"CMake",   cat:"dev",
    desc:"跨平台构建生成器，出 Make/Ninja/VS 工程。",
    intro:"CMake 不直接构建，它生成构建系统：CMakeLists.txt 描述项目，然后产出 Makefile、Ninja 文件或 Visual Studio 工程。各平台构建系统的差异被它挡在外面，C/C++ 项目于是能到处构建。LLVM、Vulkan 这类大型项目用的就是它。",
    features:[
      "一套配置，各平台构建系统都能生成",
      "CMakeLists.txt 声明式描述项目",
      "Make、Ninja、Visual Studio 都能出",
      "依赖管理、包查找在行",
      "大型 C/C++ 项目的标配",
      "开源（BSD-3-Clause），跨平台，用得广"
    ],
    tags:["构建工具","CMake","跨平台"], lang:"C++", lic:"BSD-3-Clause", repo:"Kitware/CMake" },

  { name:"Cargo",   cat:"dev",
    desc:"Rust 官方构建与包管理，Cargo.toml 管到底。",
    intro:"Cargo 是 Rust 官方的构建和包管理工具。Cargo.toml 声明项目和依赖，构建、测试、文档生成、发布到 crates.io 全自动。依赖解析、增量编译、工作区管理都顺手，Rust 的工程体验一大半是它给的。",
    features:[
      "项目和依赖写进 Cargo.toml",
      "构建、测试、文档、发布一条龙",
      "依赖解析聪明，版本冲突会处理",
      "增量编译，大项目也不慢",
      "工作区管 monorepo",
      "开源（MIT），Rust 官方，生态核心"
    ],
    tags:["包管理","Rust","构建"], lang:"Rust", lic:"MIT", repo:"rust-lang/cargo" },

  { name:"Yarn",    cat:"dev",
    desc:"Facebook 做的 JavaScript 包管理器。",
    intro:"Yarn 是 Facebook 开发的 JavaScript 包管理器，起因是 npm 当时慢、不够稳。Yarn 1 靠全局缓存和确定性安装站稳；Yarn 2+（Berry）加了插件、工作区、零安装 PnP 这些新东西。前端生态里它占一席，大型项目选它的不少。",
    features:[
      "全局缓存，装包快",
      "yarn.lock 保证安装确定",
      "工作区能管 monorepo",
      "Yarn Berry 走插件系统",
      "PnP 零安装，node_modules 可以不生成",
      "开源（BSD-2-Clause），跨平台，用得广"
    ],
    tags:["包管理","JavaScript","前端"], lang:"JavaScript", lic:"BSD-2-Clause", repo:"yarnpkg/berry" },

  { name:"Babel",   cat:"dev",
    desc:"JS 编译器，新语法转成旧环境能跑的。",
    intro:"Babel 把新语法编译回兼容代码：ES6+、TypeScript、JSX 写代码，产出旧环境跑得动的 ES5。新语言特性和旧浏览器兼容这两头就这样接上了，用未来语法写今天的代码，背后干活的多数是它。",
    features:[
      "ES6+ / TypeScript / JSX 转译到 ES5",
      "插件和预设系统，定制空间大",
      "装饰器、模块转换都支持",
      "跟 Webpack、Vite 这些构建工具搭着用",
      "旧浏览器兼容性由它兜底",
      "开源（MIT），跨平台，前端标配"
    ],
    tags:["转译","JavaScript","编译"], lang:"JavaScript", lic:"MIT", repo:"babel/babel" },

  { name:"ESLint",   cat:"dev",
    desc:"JS/TS 代码检查，统一团队代码风格。",
    intro:"ESLint 是可插拔的 JavaScript/TypeScript 检查工具，边写边抓潜在 bug，顺带统一代码风格，规则团队自己定。插件生态大，React、Vue、TypeScript 的特定模式都有人写了检测。配 Prettier，现代前端的代码质量门神。",
    features:[
      "静态检查，抓 bug 也抓坏味道",
      "代码风格统一，团队有规范",
      "规则可插拔，严格程度自己调",
      "React、Vue、TypeScript 都支持",
      "编辑器里实时提示",
      "开源（MIT），跨平台，前端标配"
    ],
    tags:["代码检查","JavaScript","Lint"], lang:"JavaScript", lic:"MIT", repo:"eslint/eslint" },

  { name:"Prettier", cat:"dev",
    desc:"代码格式化，格式之争到它为止。",
    intro:"Prettier 是“有意见的”代码格式化工具，JS、TypeScript、CSS、HTML、Markdown 按统一规则重新排版。自定义选项故意给得少，图的就是终结格式争论。跟 ESLint 搭着，团队代码风格想不一致都难。",
    features:[
      "格式强制统一，争论到此为止",
      "JS、TS、CSS、HTML、Markdown 都排",
      "零配置，装上就用",
      "编辑器里保存即格式化",
      "和 ESLint 搭着用",
      "开源（MIT），跨平台，社区庞大"
    ],
    tags:["格式化","代码风格","前端"], lang:"JavaScript", lic:"MIT", repo:"prettier/prettier" },

  { name:"Vitest",  cat:"dev",
    desc:"Vite 团队的单元测试框架，快且现代。",
    intro:"Vitest 是 Vite 团队做的现代前端单元测试框架，直接复用 Vite 构建管线，启动和热更新都快。ESM、TypeScript、JSX 原生支持。API 跟 Jest 高度兼容，迁移花不了多少功夫；Vite 生态的项目跑测试，多半用它。",
    features:[
      "Vite 驱动，启动、热更新都快",
      "ESM、TypeScript、JSX 原生支持",
      "API 兼容 Jest，迁过去成本低",
      "快照、Mock、覆盖率都有",
      "并行执行，测试套件大了也不慢",
      "开源（MIT），跨平台，Vite 生态标配"
    ],
    tags:["测试","单元测试","前端"], lang:"TypeScript", lic:"MIT", repo:"vitest-dev/vitest" },

  { name:"Gatsby",  cat:"dev",
    desc:"React 静态站点框架，内容靠 GraphQL 拉。",
    intro:"Gatsby 是基于 React 的静态站点框架，CMS、API、Markdown 这些数据源统一走 GraphQL 取，构建出高性能静态站。代码自动分割、资源预取、图片优化，站快，SEO 也友好。营销站、文档、博客这类内容站，选它的多。",
    features:[
      "React 写页面，组件化开发",
      "GraphQL 统一接 CMS、API、文件",
      "代码分割和预取自动做",
      "图片优化、懒加载内置",
      "全站静态生成，SEO 友好",
      "开源（MIT），跨平台，插件多"
    ],
    tags:["静态站点","React","内容"], lang:"JavaScript", lic:"MIT", repo:"gatsbyjs/gatsby" },

  { name:"Next.js", cat:"dev",
    desc:"React 全栈框架，SSR/SSG/ISR 一应俱全。",
    intro:"Next.js 是 Vercel 的 React 全栈框架：服务端渲染 SSR、静态生成 SSG、增量静态再生 ISR、API 路由，一套里都有。SPA 的交互体验加上服务端的性能与 SEO，两头都要。路由走文件即路由的约定式设计，全栈开发省掉不少配置功夫。",
    features:[
      "SSR / SSG / ISR，渲染方式随选",
      "文件即路由，约定优于配置",
      "API 路由和中间件内置",
      "代码分割、图片优化自动来",
      "前端、后端、边缘一体化",
      "开源（MIT），跨平台，生态大"
    ],
    tags:["框架","React","全栈"], lang:"JavaScript", lic:"MIT", repo:"vercel/next.js" },

  { name:"Dify",        cat:"ai",
    desc:"LLM 应用开发平台，可视化编排带 RAG。",
    intro:"Dify 是开源 LLM 应用开发平台，AI 应用靠可视化拼出来。拖拽式工作流、RAG 知识库、模型管理、Agent 编排都有，工程背景浅的团队也能搭 AI 应用。大模型和向量数据库支持多家，企业接 AI 时常拿它当底座。",
    features:[
      "工作流可视化编排",
      "RAG 知识库内置",
      "大模型、向量库支持多家",
      "Agent 编排，能调工具",
      "应用有监控和日志",
      "开源（MIT），跨平台，企业场景接得住"
    ],
    tags:["LLM","应用平台","RAG"], lang:"TypeScript", lic:"MIT", repo:"langgenius/dify" },

  { name:"Flowise",     cat:"ai",
    desc:"拖拽搭 LLM 流，可视化拼 AI 应用。",
    intro:"Flowise 是开源的拖拽式 LLM 流构建器，大模型、向量库、工具用可视化节点串起来，AI 应用和聊天机器人搭得很快。节点能自定义，支持 Agent，模型和嵌入服务内置多种。不想写代码就把 AI 流搭起来，原型和企业内网部署都合适。",
    features:[
      "编排靠拖拽，画节点连线",
      "模型、向量库内置多种",
      "Agent 和自定义节点支持",
      "聊天机器人一键生成",
      "自托管、云端都行",
      "开源（Apache-2.0），跨平台，上手快"
    ],
    tags:["LLM","流构建","可视化"], lang:"TypeScript", lic:"Apache-2.0", repo:"FlowiseAI/Flowise" },

  { name:"n8n",         cat:"ai",
    desc:"可自托管的工作流自动化平台，AI 节点多。",
    intro:"n8n 是可自托管的工作流自动化平台，用可视化节点把各种服务和 API 连起来。AI 节点接大模型、向量库、Agent，自动化流程里就能用 AI 能力。集成有数百个，企业找流程自动化的灵活选项，它会入围。",
    features:[
      "工作流可视化编排",
      "服务集成数百个",
      "AI 节点覆盖大模型、向量库、Agent",
      "可自托管，数据在自己手里",
      "代码节点留着灵活出口",
      "开源（Sustainable Use License），跨平台"
    ],
    tags:["自动化","工作流","AI"], lang:"TypeScript", lic:"Sustainable Use License", repo:"n8n-io/n8n" },

  { name:"Replicate",   cat:"ai",
    desc:"托管模型推理平台，一个 API 调各家模型。",
    intro:"Replicate 把数万个开源模型——图像、音频、视频、LLM——封成简单的 API 调用。模型不用自己部署，一行代码就能调 Stable Diffusion、Whisper。调模型像调普通 API 一样省事，原型和生产阶段拿它当底座的都多。",
    features:[
      "数万个开源模型托管着",
      "一行 API 调用，不用部署",
      "图像、音频、视频、LLM 都覆盖",
      "按需计费，规模弹性伸缩",
      "自定义模型也能部署上去",
      "商业平台，API 稳，模型选择多"
    ],
    tags:["推理","模型托管","API"], lang:"Python", lic:"Proprietary", repo:"replicate", official:"https://replicate.com/" },

  { name:"Modal",       cat:"ai",
    desc:"云端 AI 计算平台，Serverless 跑 GPU 任务。",
    intro:"Modal 是云端 AI 计算平台：GPU 任务用 Python 函数定义，Serverless 方式运行，服务器不用管。GPU 调度、依赖、扩缩容自动处理，推理和训练像调函数一样简单。AI 工程师部署推理服务，这两年用它的人明显多了。",
    features:[
      "GPU 任务写成 Python 函数",
      "Serverless，服务器不用自己管",
      "GPU 调度和扩缩容自动来",
      "依赖自动打包",
      "推理、训练都能跑",
      "商业平台，开发体验好"
    ],
    tags:["计算","GPU","Serverless"], lang:"Python", lic:"MIT", repo:"modal-labs/modal-client" },

  { name:"Weights & Biases", cat:"ai",
    desc:"ML 实验跟踪与模型管理工具，团队常用。",
    intro:"Weights & Biases（W&B）记录训练指标、超参、代码版本，实验的可视化对比和协作都在上面。模型注册、部署、评估、Agent 追踪也归它管。AI 团队管实验和模型，多半绕不开它，研发效率提得明显。",
    features:[
      "实验跟踪，可视化对比",
      "超参和代码版本都记录",
      "模型注册与管理",
      "模型能部署、能评估",
      "团队协作带评论",
      "商业平台（有免费额度），配套成熟"
    ],
    tags:["实验跟踪","ML","协作"], lang:"Python", lic:"MIT", repo:"wandb/wandb" },

  { name:"MLflow",      cat:"ai",
    desc:"ML 生命周期管理框架，开源可自托管。",
    intro:"MLflow 是开源的机器学习生命周期框架，实验跟踪、模型注册、部署、监控四件事一起管。实验用统一 API 记录，Web UI 里做对比，数据科学团队管 ML 项目常把它当开源标准。可自托管，数据不出门，对隐私敏感的团队合适用。",
    features:[
      "实验跟踪、对比",
      "模型注册带版本管理",
      "能部署到多种环境",
      "监控加漂移检测",
      "开源，可自托管",
      "开源（Apache-2.0），跨平台，ML 圈标准件"
    ],
    tags:["ML","实验管理","开源"], lang:"Python", lic:"Apache-2.0", repo:"mlflow/mlflow" },

  { name:"DVC",         cat:"ai",
    desc:"数据版本控制工具，给数据集上 Git。",
    intro:"DVC（Data Version Control）把大型数据集、模型、环境像 Git 一样做版本。代码进 Git，数据进 DVC，“数据集太大进不了 Git”这个疙瘩就这么解了。云存储、缓存、协作都支持，数据科学项目管大文件，想到的一般是它。",
    features:[
      "数据集版本化，Git 那套路子",
      "跟 Git 搭着用，配合顺",
      "云存储和缓存支持",
      "大文件同步效率高",
      "实验和数据能关联起来",
      "开源（Apache-2.0），跨平台，数据这边标准"
    ],
    tags:["数据","版本控制","ML"], lang:"Python", lic:"Apache-2.0", repo:"treeverse/dvc" },

  { name:"LangSmith",   cat:"ai",
    desc:"LangChain 的 LLM 应用可观测与评估平台。",
    intro:"LangSmith 出自 LangChain 团队，LLM 应用的每一步调用都追踪，调试、评估、监控、回归测试在一个平台里。LLM 应用不再是黑盒，哪里不对看得见、改得动，生产级应用拿它做质量兜底。",
    features:[
      "LLM 应用全链路追踪",
      "评估和回归测试",
      "调试与监控",
      "数据集管理",
      "和 LangChain 深度集成",
      "商业平台（有免费额度），生产够用"
    ],
    tags:["可观测","评估","LLM"], lang:"TypeScript", lic:"MIT", repo:"langchain-ai/langsmith-sdk" },

  { name:"Langfuse",    cat:"ai",
    desc:"开源 LLM 可观测平台，追踪加评估。",
    intro:"Langfuse 是开源的 LLM 应用可观测平台，追踪、评估、提示管理、监控都有。常被当 LangSmith 的开源替代，自托管后数据自己管。LangChain、LlamaIndex、原生调用都支持，团队要可观测的 LLM 应用，开源路线里它常入选。",
    features:[
      "追踪 LLM 应用调用",
      "评估和提示管理",
      "监控带成本分析",
      "可自托管，开源",
      "多种 LLM 框架都接",
      "开源（MIT），跨平台，可自托管"
    ],
    tags:["可观测","评估","开源"], lang:"TypeScript", lic:"MIT", repo:"langfuse/langfuse" },

  { name:"Helicone",    cat:"ai",
    desc:"LLM API 网关与可观测，成本统一监控。",
    intro:"Helicone 在 LLM 调用前面加一层网关，记录、缓存、监控、限额统一做。多家 LLM 提供商都支持，成本分析、调试、评估齐全。团队想把 LLM 调用和花费收拢到一起，它够实用，接进去也不费事。",
    features:[
      "LLM API 网关，一个口子进出",
      "成本分析和监控",
      "缓存与限额",
      "调试与追踪",
      "多家 LLM 提供商都支持",
      "商业平台（有免费额度），接入省事"
    ],
    tags:["可观测","API","成本"], lang:"TypeScript", lic:"MIT", repo:"Helicone/helicone" },

  { name:"LiteLLM",     cat:"ai",
    desc:"统一 LLM API 网关，一个接口调上百家模型。",
    intro:"LiteLLM 是统一的 LLM API 网关，拿 OpenAI 兼容接口就能调 OpenAI、Anthropic、Gemini、本地模型等 100+ 家提供商。换模型改一行就够，负载均衡、限额、监控、成本跟踪顺带着有了。多模型团队的统一接入层，选它常见。",
    features:[
      "一个接口，100+ LLM 都能调",
      "换模型只改一行",
      "负载均衡带故障转移",
      "限额、监控、成本跟踪内置",
      "可自托管，开源",
      "开源（MIT），跨平台，多模型统一"
    ],
    tags:["网关","多模型","开源"], lang:"Python", lic:"MIT", repo:"BerriAI/litellm" },

  { name:"OpenRouter",  cat:"ai",
    desc:"聚合 LLM API，一个 key 调用各家模型。",
    intro:"OpenRouter 把数百家大模型聚到一个 API 后面，OpenAI、Anthropic、Gemini、开源模型，一个 key 都能调。接口统一，路由、定价比较都在上面，哪个模型合适挑哪个。“一个 key 调所有模型”说的就是这类服务，它是现成入口。",
    features:[
      "一个 key，数百家模型",
      "接口统一，路由在内",
      "模型定价可以比较",
      "自动路由、故障转移",
      "流式和函数调用支持",
      "商业平台，便捷入口"
    ],
    tags:["多模型","聚合","API"], lang:"TypeScript", lic:"Proprietary", repo:"openrouter", official:"https://openrouter.ai/" },

  { name:"Ray",         cat:"ai",
    desc:"分布式计算框架，ML 训练与推理的引擎。",
    intro:"Ray 是开源分布式计算框架，一套简单的 Python API，把单机代码扩到集群。任务、Actor、集群调度都在，ML 训练、强化学习、推理服务底下常是它。Ray Train、Ray Serve、RLlib 把 ML 全栈盖住，大规模 AI 计算拿它当基础设施。",
    features:[
      "单机代码平移到集群",
      "Ray Train 做分布式训练",
      "Ray Serve 管推理服务",
      "RLlib 跑强化学习",
      "容错与调度自动处理",
      "开源（Apache-2.0），跨平台，ML 基础设施"
    ],
    tags:["分布式","ML","计算"], lang:"Python", lic:"Apache-2.0", repo:"ray-project/ray" },

  { name:"Baseten",     cat:"ai",
    desc:"模型推理部署平台，托管 GPU 推理服务。",
    intro:"Baseten 把机器学习模型部署成推理服务，低延迟、高并发是主打。GPU 推理、自动扩展、多模型推理优化都提供，是生产级推理服务的托管选项。要高性能推理的企业应用，可以拿它比一比。",
    features:[
      "模型部署成推理服务",
      "GPU 推理，自动扩展",
      "延迟低，并发高",
      "多种推理框架支持",
      "生产级监控",
      "商业平台，推理性能优先"
    ],
    tags:["推理","部署","GPU"], lang:"Python", lic:"Proprietary", repo:"baseten", official:"https://www.baseten.co/" },

  { name:"Together AI", cat:"ai",
    desc:"开源模型推理云，托管开源 LLM。",
    intro:"Together AI 托管 Llama、Mistral 这类开源大模型的推理 API。推理快，有微调、批量推理，GPU 集群不用自己建也能用开源模型。想用开源模型又不想操心运维的，它是常见选项，性能和价格都兼顾。",
    features:[
      "开源 LLM 推理托管",
      "推理快，支持批量",
      "模型微调",
      "GPU 集群不必自建",
      "围着开源模型转",
      "商业平台，性能价格兼顾"
    ],
    tags:["推理","开源模型","云"], lang:"Python", lic:"MIT", repo:"togethercomputer/together-python", official:"https://www.together.ai/" },

  { name:"Anyscale",    cat:"ai",
    desc:"Ray 云平台，分布式 ML 托管服务。",
    intro:"Anyscale 是 Ray 背后的公司做的云平台，提供 Ray 的托管服务与开发环境。分布式训练、推理、数据处理，Ray 能干的它代运维。GPU 集群、开发环境、模型服务都在里面，企业级 Ray 应用想托管，这是官方路线。",
    features:[
      "Ray 托管服务",
      "GPU 集群加开发环境",
      "分布式训练与推理",
      "运维免了，弹性扩展",
      "模型服务与监控",
      "商业平台，Ray 官方云"
    ],
    tags:["分布式","ML","托管"], lang:"Python", lic:"Proprietary", repo:"anyscale", official:"https://www.anyscale.com/" },

  { name:"Lightning AI", cat:"ai",
    desc:"PyTorch Lightning 生态，训练框架与云。",
    intro:"Lightning AI 是 PyTorch Lightning 背后的平台，训练框架、云开发环境、模型部署串成一条。训练循环被简洁的 API 抽象掉，ML 实验跑得更勤。云平台给 GPU、实验跟踪、模型服务，是 PyTorch 用户的一条现代工作流。",
    features:[
      "PyTorch Lightning 训练框架",
      "云开发环境带 GPU",
      "实验跟踪与管理",
      "模型部署与服务",
      "API 简洁，实验省劲",
      "开源（Apache-2.0），跨平台，PyTorch 生态"
    ],
    tags:["ML","训练","PyTorch"], lang:"Python", lic:"Apache-2.0", repo:"Lightning-AI/pytorch-lightning" },

  { name:"BentoML",     cat:"ai",
    desc:"模型服务框架，把 ML 模型打包成 API。",
    intro:"BentoML 把机器学习模型打包成标准化的推理服务，产物叫 Bento。ML 框架支持多种，容器化部署、自动扩展、监控跟着来。模型从实验代码挪进生产服务，中间这段 MLOps 的路它来铺。",
    features:[
      "模型打包成标准化服务",
      "多种 ML 框架都接",
      "部署走容器化",
      "自动扩展和监控",
      "MLOps 工作流顺带理顺",
      "开源（Apache-2.0），跨平台，专做模型服务"
    ],
    tags:["模型服务","MLOps","部署"], lang:"Python", lic:"Apache-2.0", repo:"bentoml/BentoML" },

  { name:"DeepEval",    cat:"ai",
    desc:"LLM 评估框架，像 pytest 那样测 LLM。",
    intro:"DeepEval 是 LLM 应用评估框架，对 LLM 输出做断言式评估，写法像 pytest。忠实度、相关性、毒性这些指标现成，批量评估和 CI 集成都支持。LLM 质量评估因此像单元测试一样可重复、可自动化，CI 里跑测试拿它顺手。",
    features:[
      "单元测试的思路评估 LLM",
      "忠实度、相关性、毒性等指标",
      "批量评估带报告",
      "CI 集成",
      "评估器可自定义",
      "开源（MIT），跨平台，专做 LLM 评估"
    ],
    tags:["评估","LLM","测试"], lang:"Python", lic:"MIT", repo:"confident-ai/deepeval" },

  { name:"Ragas",       cat:"ai",
    desc:"RAG 应用评估框架，专测检索增强质量。",
    intro:"Ragas 专为 RAG 应用做评估：检索增强生成的忠实度、答案相关性、上下文精度都打分。打分由 LLM 代劳，不用人工标注，RAG 系统调优从此有数可依。做 RAG 项目要评质量，它是常用工具。",
    features:[
      "评估对象就是 RAG 应用",
      "忠实度、相关性、上下文精度",
      "LLM 自动打分，免标注",
      "评估数据集能生成",
      "主流 LLM 都集成",
      "开源（Apache-2.0），跨平台，RAG 评估"
    ],
    tags:["评估","RAG","LLM"], lang:"Python", lic:"Apache-2.0", repo:"vibrantlabsai/ragas" },

  { name:"Braintrust",  cat:"ai",
    desc:"LLM 评估与实验平台，提示模型放一起比。",
    intro:"Braintrust 是 LLM 评估与实验平台，提示、模型、参数组合的效果系统地摆在一起比。评估数据集、批量运行、可视化对比都有，LLM 迭代不再靠感觉。团队要优化 LLM 应用效果，它是实用的一档。",
    features:[
      "提示和模型横向对比",
      "评估数据集，批量跑",
      "效果对比可视化",
      "版本管理带协作",
      "CI 集成",
      "商业平台（有免费额度），LLM 实验台"
    ],
    tags:["评估","实验","LLM"], lang:"TypeScript", lic:"Proprietary", repo:"braintrust", official:"https://www.braintrust.dev/" },

  { name:"Humanloop",   cat:"ai",
    desc:"LLM 应用开发评估平台，提示能版本化。",
    intro:"Humanloop 管 LLM 应用的开发、评估、监控、微调，提示有版本可回滚。LLM 应用被当成普通软件来管：可版本化、可评估、可监控。团队管理提示和应用，它是较新的一条路。",
    features:[
      "提示版本化管理",
      "评估与监控",
      "模型微调",
      "团队协作",
      "多种 LLM 都集成",
      "商业平台，管 LLM 应用"
    ],
    tags:["评估","提示","LLM"], lang:"TypeScript", lic:"Proprietary", repo:"humanloop", official:"https://humanloop.com/" },

  { name:"Phoenix",     cat:"ai",
    desc:"Arize 的 LLM 可观测与评估平台，开源。",
    intro:"Phoenix 是 Arize 推出的开源 LLM 可观测与评估平台，调用追踪、评估、数据集管理都在。走 OpenTelemetry 标准，可自托管。它与 LangSmith、Langfuse 同属 LLM 可观测这条赛道。",
    features:[
      "追踪 LLM 应用调用",
      "评估加数据集管理",
      "OpenTelemetry 标准打底",
      "可自托管，开源",
      "多种 LLM 框架支持",
      "开源（Elastic License），跨平台，可自托管"
    ],
    tags:["可观测","评估","开源"], lang:"Python", lic:"Elastic License", repo:"Arize-ai/phoenix" },

  { name:"TruLens",     cat:"ai",
    desc:"给 LLM 输出打分的评估框架，靠反馈函数。",
    intro:"TruLens 用“反馈函数”给 LLM 输出打分：相关性、忠实度这类指标都能量化。改了一版提示、换了一个模型，实验记录能直接对比，评估这件事从此有迹可循。做 LLM 质量保障的开源框架，它是较早出名的一批。",
    features:[
      "用反馈函数给模型输出打分",
      "相关性、忠实度这类指标都有",
      "实验可追踪，版本之间能对比",
      "顺带把数据集管起来",
      "与 LlamaIndex 集成",
      "开源（MIT），跨平台，LLM 评估"
    ],
    tags:["评估","LLM","开源"], lang:"Python", lic:"MIT", repo:"truera/trulens" },

  { name:"Giskard",     cat:"ai",
    desc:"给 ML 和 LLM 做安全测试，专找模型漏洞。",
    intro:"Giskard 干的活像给模型做渗透测试：偏见、鲁棒性、数据泄露、提示注入，它自动扫一遍，把模型的安全与公平性问题翻出来，还附修复建议。模型安全测试这个领域，它是领先的开源工具。",
    features:[
      "测模型的安全性和公平性",
      "偏见、鲁棒性问题自动挖出来",
      "检测提示注入",
      "能查数据泄露",
      "出报告，还带修复建议",
      "开源（Apache-2.0），跨平台，模型安全"
    ],
    tags:["安全","测试","ML"], lang:"Python", lic:"Apache-2.0", repo:"Giskard-AI/giskard-oss" },

  { name:"PromptLayer", cat:"ai",
    desc:"给 LLM 提示做版本管理的观测平台。",
    intro:"PromptLayer 把每一次 LLM 调用都记录下来：提示改过几版、效果如何，全都可查。版本化、监控、评估、协作一套都有，团队的提示从此像代码一样可管理、可追踪。做 LLM 应用要管提示，它是实用选项。",
    features:[
      "提示有版本，改动可回溯",
      "每次 LLM 调用都留痕",
      "监控、评估都在平台里",
      "支持团队一起用",
      "与多种 LLM 集成",
      "商业平台（有免费额度），提示管理"
    ],
    tags:["提示","可观测","LLM"], lang:"TypeScript", lic:"Proprietary", repo:"promptlayer", official:"https://www.promptlayer.com/" },

  { name:"Galileo",     cat:"ai",
    desc:"生产环境 LLM 应用的评估与监控。",
    intro:"Galileo 盯着生产里的 LLM 应用：幻觉检测、安全评估、回归测试、生产监控，质量变成可量化、可持续观察的指标。应用真上线跑起来，光靠离线评测不够，它补的就是这一段。",
    features:[
      "检测幻觉，顺带查质量",
      "做安全评估",
      "改提示前后的回归测试",
      "线上运行持续监控",
      "评估数据集",
      "商业平台，生产级 LLM 质量"
    ],
    tags:["评估","监控","LLM"], lang:"Python", lic:"Proprietary", repo:"galileo", official:"https://galileo-ai.com/" },

  { name:"Patronus AI", cat:"ai",
    desc:"LLM 输出质量与安全的专业评估。",
    intro:"Patronus AI 专门评估 LLM 输出：幻觉检测、安全性、可靠性，一项项给出量化结果，报告直接出。团队想系统回答“这版输出到底行不行”，拿它跑一轮就行。LLM 质量保障的专用平台。",
    features:[
      "专测幻觉",
      "安全性和可靠性一起评",
      "评估数据集",
      "与多种 LLM 集成",
      "结果出成报告",
      "商业平台，LLM 质量评估"
    ],
    tags:["评估","幻觉","LLM"], lang:"Python", lic:"Proprietary", repo:"patronus-ai", official:"https://www.patronus.ai/" },

  { name:"Haystack",    cat:"ai",
    desc:"开源 RAG 框架，拼管道做搜索问答。",
    intro:"Haystack 由 Deepset 开发，做检索增强生成（RAG）的开源框架。搜索、问答这类应用被拆成可组合的管道组件，接上你选的 LLM 和向量库就能跑，文档处理、评估、监控也都覆盖。企业级 RAG 的开源选项，它算标准之一。",
    features:[
      "搭 RAG 和搜索类应用",
      "组件拼成管道，随便组合",
      "支持多种 LLM 与向量库",
      "文档处理、检索都覆盖",
      "带评估和监控",
      "开源（Apache-2.0），跨平台，RAG 标准"
    ],
    tags:["RAG","搜索","LLM"], lang:"Python", lic:"Apache-2.0", repo:"deepset-ai/haystack" },

  { name:"Cohere",      cat:"ai",
    desc:"主打企业市场的 LLM API，RAG 与嵌入见长。",
    intro:"Cohere 是家 LLM 公司，Command 系列 API 面向企业场景，RAG、嵌入、分类、摘要这些任务上成绩靠前。模型强调安全可控、对企业友好，不少公司拿它做内部 AI 应用，多语言也支持。LLM API 市场里它占重要一席。",
    features:[
      "企业级 LLM API（Command）",
      "RAG 和嵌入是强项",
      "强调安全可控，对企业友好",
      "多语言支持",
      "分类、摘要等任务",
      "商业平台，企业级 LLM"
    ],
    tags:["LLM","API","企业"], lang:"Python", lic:"MIT", repo:"cohere-ai/cohere-python" },

  { name:"Mistral",     cat:"ai",
    desc:"欧洲来的开源大模型，Mistral 系列。",
    intro:"Mistral 是欧洲的 AI 公司，Mistral 7B、Mistral Large 这些开源模型性能和效率都不俗，权重开放，被大量微调和部署。开源 LLM 圈聊到欧洲玩家，它基本就是代表。许可证为 Mistral Research Model License。",
    features:[
      "Mistral 系列开源 LLM",
      "性能和效率都不俗",
      "被大量微调和部署",
      "开源权重",
      "欧洲 AI 公司的代表",
      "开源（Mistral Research Model License）"
    ],
    tags:["LLM","开源","模型"], lang:"Jupyter Notebook", lic:"Mistral Research Model License", repo:"mistralai/mistral-inference" },

  { name:"Llama",       cat:"ai",
    desc:"Meta 的开源大模型系列，Llama 2/3。",
    intro:"Llama 是 Meta 放出来的开源大语言模型系列，Llama 2、Llama 3 一路更新，撑起了开源 LLM 生态的底座。7B 到 405B 多个规格，多语言，被海量微调、衍生出无数模型和应用。开源 LLM 的影响力，它排头一份。",
    features:[
      "Llama 系列开源 LLM",
      "开源 LLM 生态的地基",
      "微调、衍生模型数不清",
      "多规模（7B-405B）",
      "多语言支持",
      "开源（Llama Community License）"
    ],
    tags:["LLM","开源","Meta"], lang:"Python", lic:"Llama Community License", repo:"meta-llama/llama-models" },

  { name:"Gemini",      cat:"ai",
    desc:"Google 的多模态 LLM 系列。",
    intro:"Gemini 是 Google 的模型系列核心，文本、图像、音频、视频都能理解和生成，推理、多模态、代码任务上成绩靠前，上下文也长。通过 API 和 Gemini App 提供服务。要用 Google 的多模态能力，找它就对了。",
    features:[
      "文本、图像、音频、视频全模态",
      "推理和代码是强项",
      "上下文窗口长",
      "API 加 Gemini App",
      "Google AI 战略核心",
      "商业平台，多模态领先"
    ],
    tags:["LLM","多模态","Google"], lang:"Python", lic:"Proprietary", repo:"google-gemini/gemini-api", official:"https://gemini.google.com/" },

  { name:"DeepSeek",    cat:"ai",
    desc:"中国公司的开源大模型，性价比高。",
    intro:"DeepSeek 是中国的 AI 公司，DeepSeek V2、V3 这些开源模型靠高性价比和强推理出的名：成本不高，能力接近顶级模型，全球开源社区都用得多。开源权重，多语言，是开源 LLM 市场的重要一极。",
    features:[
      "DeepSeek 系列开源 LLM",
      "便宜，推理还强",
      "开源权重",
      "多语言支持",
      "全球社区都爱用",
      "开源（MIT 等），开源 LLM 重要力量"
    ],
    tags:["LLM","开源","中国"], lang:"Python", lic:"MIT", repo:"deepseek-ai/DeepSeek-V3" },

  { name:"Figma",       cat:"design",
    desc:"浏览器里跑的设计工具，多人同时编辑。",
    intro:"Figma 跑在浏览器里，设计团队多人同时编辑同一个文件，原型、设计系统、Dev Mode 一环扣一环，从设计到交付不用倒腾文件。现在做界面设计，它的主流地位没什么可争，团队协同体验也是领先的。",
    features:[
      "浏览器里直接协作设计",
      "实时多人编辑",
      "原型、设计系统都有",
      "Dev Mode 交付",
      "插件装一大堆",
      "商业软件（有免费层），跨平台，界面设计"
    ],
    tags:["界面设计","协作","原型"], lang:"C++", lic:"Proprietary", repo:"figma/figma", official:"https://www.figma.com/" },

  { name:"Sketch",      cat:"design",
    desc:"macOS 老牌界面设计工具，矢量编辑。",
    intro:"Sketch 是 macOS 上的老牌界面设计工具，矢量编辑、符号、原型是看家功能，曾经长期是 iOS 设计的事实标准，插件成熟。只支持 macOS，Mac 用户做界面和设计系统，它仍是常青树。",
    features:[
      "macOS 矢量界面设计",
      "符号功能撑起设计系统",
      "能做原型交互",
      "插件又多又成熟",
      "仅限 macOS",
      "商业软件，macOS，界面设计经典"
    ],
    tags:["界面设计","macOS","矢量"], lang:"Objective-C", lic:"Proprietary", repo:"sketch-hq/sketch-api", official:"https://www.sketch.com/" },

  { name:"Adobe XD",    cat:"design",
    desc:"Adobe 家的界面设计与原型工具。",
    intro:"Adobe XD 是 Adobe 的界面设计与原型工具：矢量编辑、交互原型、共享设计，跟 Photoshop、Illustrator 互相联动。团队已经泡在 Adobe 那套里的，接它顺；工具本身跨平台。",
    features:[
      "矢量界面设计",
      "交互原型能做",
      "与 Adobe 生态联动",
      "设计稿可共享",
      "跨平台",
      "商业软件（Adobe），界面设计"
    ],
    tags:["界面设计","原型","Adobe"], lang:"C++", lic:"Proprietary", repo:"adobe/xd", official:"https://www.adobe.com/products/xd.html" },

  { name:"Canva",       cat:"design",
    desc:"在线平面设计，模板多，不用设计功底。",
    intro:"Canva 是在线平面设计工具，模板海量，海报、PPT、社媒图、视频套模板改改就能用，还能在线协作、挂品牌套件。不会设计也能做出像样的视觉内容，大众用得多的一款在线设计工具。",
    features:[
      "模板海量，上手没门槛",
      "海报、PPT、社媒图",
      "在线协作",
      "品牌套件",
      "视频与动画",
      "商业软件（有免费层），跨平台，大众设计"
    ],
    tags:["平面设计","模板","在线"], lang:"JavaScript", lic:"Proprietary", repo:"canva/canva", official:"https://www.canva.com/" },

  { name:"Framer",      cat:"design",
    desc:"React 驱动，设计完直接发布成网站。",
    intro:"Framer 让设计师从设计稿直接走到上线网站：React 驱动，动画、交互、响应式都内建，代码一行不写。做营销站、作品集这类站点，它是设计驱动建站的热门选择。",
    features:[
      "设计稿直接变上线网站",
      "React 驱动",
      "动画、交互内建",
      "响应式",
      "无代码",
      "商业软件（有免费层），跨平台，建站"
    ],
    tags:["建站","设计","React"], lang:"TypeScript", lic:"Proprietary", repo:"framer/framer", official:"https://www.framer.com/" },

  { name:"Webflow",     cat:"design",
    desc:"可视化建站，设计界面直接生成网站。",
    intro:"Webflow 用设计界面直接生成网站，CMS、动画、交互都在里面，代码不用碰。设计师做出什么样，网站就是什么样。营销站、企业站这类设计驱动建站，它领先。",
    features:[
      "在设计界面里搭网站",
      "内置 CMS",
      "动画与交互",
      "响应式",
      "不写代码直接出站",
      "商业软件（有免费层），跨平台，建站"
    ],
    tags:["建站","无代码","CMS"], lang:"JavaScript", lic:"Proprietary", repo:"webflow/webflow", official:"https://webflow.com/" },

  { name:"Miro",       cat:"design",
    desc:"在线白板，远程团队画图开会。",
    intro:"Miro 是在线协作白板，画布无限大，头脑风暴、工作坊、流程图、看板都摊在上面，远程团队实时一起画。数字化白板这件事，它是主流答案，团队协作和工作坊里出镜率很高。",
    features:[
      "无限画布，多人协作",
      "头脑风暴、工作坊",
      "流程图、看板",
      "自带大量模板",
      "改动实时同步",
      "商业软件（有免费层），跨平台，协作白板"
    ],
    tags:["白板","协作","工作坊"], lang:"JavaScript", lic:"Proprietary", repo:"mirohq/miro", official:"https://miro.com/" },

  { name:"Whimsical",   cat:"design",
    desc:"轻量在线工具，流程图线框图快速出。",
    intro:"Whimsical 主打一个快：流程图、线框图、思维导图、文档，几分钟画出雏形，支持实时协作。产品与设计团队想把想法快速可视化，它轻便好用，不用大动干戈。",
    features:[
      "流程图、线框图几笔成型",
      "思维导图",
      "文档与看板",
      "实时协作",
      "轻，上手没成本",
      "商业软件（有免费层），跨平台，轻量协作"
    ],
    tags:["流程图","线框图","协作"], lang:"JavaScript", lic:"Proprietary", repo:"whimsical/whimsical", official:"https://whimsical.com/" },

  { name:"FigJam",      cat:"design",
    desc:"Figma 家的白板，头脑风暴专用。",
    intro:"FigJam 是 Figma 带的在线协作白板：便利贴、投票、计时器，工作坊和头脑风暴的工具一开就够。跟 Figma 直接打通，想法和设计稿之间来回切很顺，模板也多，设计与产品团队常用。",
    features:[
      "在线协作白板",
      "便利贴、投票、计时器",
      "头脑风暴、工作坊",
      "跟 Figma 直接打通",
      "模板管够",
      "商业软件（有免费层），跨平台，头脑风暴"
    ],
    tags:["白板","头脑风暴","Figma"], lang:"C++", lic:"Proprietary", repo:"figma/figjam", official:"https://www.figma.com/figjam/" },

  { name:"Affinity Designer", cat:"design",
    desc:"Serif 的矢量设计软件，一次买断。",
    intro:"Affinity Designer 是 Serif 出的矢量设计软件，插画、图标、UI、品牌视觉都干得了。一次买断、不搞订阅，性能也硬，常被拿来顶替 Illustrator。买断制专业矢量设计，它基本是默认答案。",
    features:[
      "专业矢量设计",
      "插画、图标、UI、品牌",
      "一次买断，没有订阅",
      "高性能",
      "跨平台",
      "商业软件（买断），跨平台，矢量设计"
    ],
    tags:["矢量","插画","买断"], lang:"C++", lic:"Proprietary", repo:"serif/affinity", official:"https://affinity.serif.com/designer/" },

  { name:"Affinity Photo", cat:"design",
    desc:"Serif 的位图编辑，一次买断。",
    intro:"Affinity Photo 同样是 Serif 的买断制软件：照片处理、数字绘画、合成，功能对标 Photoshop，价格却便宜一截。不想按月订阅又要专业位图编辑，它就是顶替 Photoshop 的那个选择。",
    features:[
      "专业位图编辑",
      "照片处理、数字绘画",
      "一次买断，没有订阅",
      "功能对标 Photoshop",
      "跨平台",
      "商业软件（买断），跨平台，位图编辑"
    ],
    tags:["位图","照片","买断"], lang:"C++", lic:"Proprietary", repo:"serif/affinity", official:"https://affinity.serif.com/photo/" },

  { name:"Affinity Publisher", cat:"design",
    desc:"Serif 的排版软件，一次买断。",
    intro:"Affinity Publisher 是 Serif 的排版软件，书籍、杂志、传单、电子书都能排。同样买断制，跟 Designer、Photo 在同一套体系里来回联动。专业排版要走买断制，它顶 InDesign。",
    features:[
      "专业排版",
      "书籍、杂志、传单",
      "一次买断，没有订阅",
      "跟 Affinity 全家互通",
      "跨平台",
      "商业软件（买断），跨平台，排版"
    ],
    tags:["排版","书籍","买断"], lang:"C++", lic:"Proprietary", repo:"serif/affinity", official:"https://affinity.serif.com/publisher/" },

  { name:"Adobe Illustrator", cat:"design",
    desc:"矢量图形设计的老资格，行业标准。",
    intro:"Adobe Illustrator 是矢量图形设计的行业标准，插画、图标、标志、排版都在它碗里。品牌和图形设计这一行，设计师电脑里多半装着它，功能齐到什么程度呢，基本想得到的都有。",
    features:[
      "专业矢量图形设计",
      "插画、图标、标志",
      "行业标准",
      "与 Adobe 生态联动",
      "跨平台",
      "商业软件（Adobe），跨平台，矢量设计标准"
    ],
    tags:["矢量","插画","Adobe"], lang:"C++", lic:"Proprietary", repo:"adobe/illustrator", official:"https://www.adobe.com/products/illustrator.html" },

  { name:"Adobe Photoshop", cat:"design",
    desc:"位图图像处理的标准，摄影设计都离不开。",
    intro:"Adobe Photoshop 是位图图像处理的行业标准，照片编辑、合成、数字绘画、设计都能拿它干。摄影、设计、广告行业普遍在用，设计师和摄影师基本绕不开它。",
    features:[
      "专业位图图像处理",
      "照片编辑、合成、绘画",
      "行业标准",
      "与 Adobe 生态联动",
      "跨平台",
      "商业软件（Adobe），跨平台，图像处理标准"
    ],
    tags:["图像处理","合成","Adobe"], lang:"C++", lic:"Proprietary", repo:"adobe/photoshop", official:"https://www.adobe.com/products/photoshop.html" },

  { name:"Adobe InDesign", cat:"design",
    desc:"排版行业标准，书籍杂志报纸宣传册。",
    intro:"Adobe InDesign 干的是专业排版：书籍、杂志、报纸、宣传册，多页文档、样式系统、交互元素都是本行。出版与设计领域，排版默认就用它。",
    features:[
      "专业多页排版",
      "书籍、杂志、报纸",
      "行业标准",
      "样式系统、交互元素",
      "与 Adobe 生态联动",
      "商业软件（Adobe），跨平台，排版标准"
    ],
    tags:["排版","出版","Adobe"], lang:"C++", lic:"Proprietary", repo:"adobe/indesign", official:"https://www.adobe.com/products/indesign.html" },

  { name:"Adobe Lightroom", cat:"design",
    desc:"摄影师的照片管理与 RAW 调色。",
    intro:"Adobe Lightroom 围着摄影师转：RAW 处理、调色、批处理、相册管理，一整套后期流程都在里面，桌面和移动端都支持。专业摄影后期的标准工具，快门按完之后的活基本归它管。",
    features:[
      "照片管理与调色",
      "RAW 处理",
      "批处理",
      "桌面 + 移动",
      "与 Adobe 生态联动",
      "商业软件（Adobe），跨平台，摄影后期"
    ],
    tags:["摄影","调色","RAW"], lang:"C++", lic:"Proprietary", repo:"adobe/lightroom", official:"https://www.adobe.com/products/photoshop-lightroom.html" },

  { name:"Procreate",   cat:"design",
    desc:"iPad 上的专业绘画应用。",
    intro:"Procreate 是 iPad 上的专业数字绘画应用，插画、概念设计、漫画都画得。笔刷多、画起来跟手，买断制一次付清，iPad 画画它基本就是标准答案。",
    features:[
      "iPad 专业数字绘画",
      "插画、概念设计、漫画",
      "笔刷管够",
      "性能流畅",
      "仅限 iPad",
      "商业应用（买断），iPad，数字绘画标杆"
    ],
    tags:["绘画","iPad","插画"], lang:"Swift", lic:"Proprietary", repo:"procreate/procreate", official:"https://procreate.art/" },

  { name:"Adobe After Effects", cat:"design",
    desc:"动效与视频特效的行业标准。",
    intro:"Adobe After Effects 做动态图形和视频特效：动效、合成、动画，影视、广告后期的行活它全包。动效设计师的电脑上基本都有它，素材跟 Adobe 其他工具来回导也顺。",
    features:[
      "专业动态图形与特效",
      "动效、合成、动画",
      "行业标准",
      "与 Adobe 生态联动",
      "跨平台",
      "商业软件（Adobe），跨平台，动效标准"
    ],
    tags:["动效","特效","Adobe"], lang:"C++", lic:"Proprietary", repo:"adobe/after-effects", official:"https://www.adobe.com/products/aftereffects.html" },

  { name:"Adobe Acrobat", cat:"design",
    desc:"PDF 编辑、转换与签名的标准工具。",
    intro:"Adobe Acrobat 管的是 PDF 全套：编辑、创建、转换、签名、表单，加上文档管理和协作。处理 PDF 文档要专业工具，说的就是它。",
    features:[
      "PDF 直接编辑",
      "创建、转换、签名",
      "表单与协作",
      "行业标准",
      "跨平台",
      "商业软件（Adobe），跨平台，PDF 标准"
    ],
    tags:["PDF","编辑","Adobe"], lang:"C++", lic:"Proprietary", repo:"adobe/acrobat", official:"https://www.adobe.com/acrobat.html" },

  { name:"Jira",        cat:"prod",
    desc:"Atlassian 的项目跟踪，敏捷标配。",
    intro:"Jira 是 Atlassian 的项目管理与问题跟踪工具：Scrum、看板、自定义工作流、报表全套。软件开发团队的标配，功能换复杂度，配置起来费功夫。企业敏捷开发，用它的最多。",
    features:[
      "敏捷与看板管理",
      "自定义工作流",
      "报表与仪表盘",
      "与 Confluence 集成",
      "企业级，功能很全",
      "商业软件（Atlassian），跨平台，项目管理标准"
    ],
    tags:["项目管理","敏捷","看板"], lang:"Java", lic:"Proprietary", repo:"atlassian/jira", official:"https://www.atlassian.com/software/jira" },

  { name:"Linear",      cat:"prod",
    desc:"主打速度和设计感的现代项目管理。",
    intro:"Linear 是给工程团队做的项目管理工具，快到不用等，界面克制，issue 跟踪、cycles、路线图够用就好。产品与工程团队挺偏爱它，常被当作 Jira 的现代替代，新一代项目管理工具里它很出挑。",
    features:[
      "issue 快到不用等",
      "循环（Cycles）与路线图",
      "界面克制",
      "全程键盘操作",
      "体验是新一代的",
      "商业软件（有免费层），跨平台，现代项目管理"
    ],
    tags:["项目管理","issue","现代"], lang:"TypeScript", lic:"Proprietary", repo:"linear/linear", official:"https://linear.app/" },

  { name:"Notion",      cat:"prod",
    desc:"笔记、文档、数据库、项目管理拼一处。",
    intro:"Notion 是一个工作空间：笔记、文档、数据库、看板、项目管理，全用模块化的块拼出来，想要什么工具自己搭。团队的知识管理和项目协作放一个地方，“一个工具顶好几个”的说法就从它流行起来。",
    features:[
      "笔记、文档、数据库",
      "一切皆块，拼出你要的",
      "看板与项目管理",
      "团队协作",
      "模板管够",
      "商业软件（有免费层），跨平台，一体化工作空间"
    ],
    tags:["笔记","知识库","一体化"], lang:"JavaScript", lic:"Proprietary", repo:"notionhq/notion", official:"https://www.notion.so/" },

  { name:"ClickUp",     cat:"prod",
    desc:"任务、文档、目标、聊天塞进一个应用。",
    intro:"ClickUp 把任务、文档、目标、聊天塞进一个应用，列表、看板、甘特、日历多种视图随切，定制空间很大。功能多到有点杂，“一个应用替代所有”是它自己喊的口号。",
    features:[
      "任务、文档、目标、聊天",
      "多视图（列表/看板/甘特）",
      "能按你的流程深度定制",
      "目标与 OKR",
      "时间追踪",
      "商业软件（有免费层），跨平台，多功能任务管理"
    ],
    tags:["任务管理","多功能","看板"], lang:"JavaScript", lic:"Proprietary", repo:"clickup/clickup", official:"https://clickup.com/" },

  { name:"Asana",       cat:"prod",
    desc:"任务与项目管理，谁在干什么一目了然。",
    intro:"Asana 管任务和项目：分配、依赖、时间表、自动化，团队里谁在做什么、卡在哪，打开就看得到。中型团队做项目协作选它的不少，任务管理的老牌商业方案。",
    features:[
      "任务分配与依赖",
      "时间表与里程碑",
      "自动化",
      "多视图",
      "团队协作",
      "商业软件（有免费层），跨平台，任务管理"
    ],
    tags:["任务管理","项目","协作"], lang:"JavaScript", lic:"Proprietary", repo:"asana/asana", official:"https://asana.com/" },

  { name:"Monday.com",  cat:"prod",
    desc:"彩色表格管项目，工作流拖出来就行。",
    intro:"Monday.com 自称工作操作系统，界面是一排彩色表格：项目、任务、CRM、运营都塞进去，工作流靠拖拽配，自动化也能挂。定制空间大，团队想怎么管活就怎么搭。",
    features:[
      "可视化工作管理",
      "项目、任务、CRM、运营",
      "拖拽配置工作流",
      "自动化",
      "定制空间大",
      "商业软件，跨平台，工作操作系统"
    ],
    tags:["工作管理","可视化","定制"], lang:"JavaScript", lic:"Proprietary", repo:"mondaycom/monday", official:"https://monday.com/" },

  { name:"Trello",      cat:"prod",
    desc:"看板管理入门款，卡片拖来拖去。",
    intro:"Trello 是看板任务管理的入门标准：卡片加列表，任务拖过来拖过去就管完了，简单直白。个人待办、轻量团队任务都够用，上手几乎不需要教学。",
    features:[
      "看板式任务管理",
      "卡片与列表",
      "全靠拖拽",
      "标签与成员",
      "简单直观",
      "商业软件（有免费层），跨平台，看板入门"
    ],
    tags:["看板","任务","简单"], lang:"JavaScript", lic:"Proprietary", repo:"trello/trello", official:"https://trello.com/" },

  { name:"Basecamp",    cat:"prod",
    desc:"37signals 出品，反复杂的项目管理。",
    intro:"Basecamp 是 37signals 做的，主张少即是多：项目按“营地”组织，讨论、日程、待办各归各位，刻意不做花哨功能，也不催你时刻在线。讨厌复杂工具的几个人小团队，用它正合适。",
    features:[
      "营地式项目管理",
      "刻意减少打扰",
      "邮件与讨论",
      "日程与待办",
      "功能收得很紧",
      "商业软件（37signals），跨平台，简洁项目管理"
    ],
    tags:["项目管理","简洁","营地"], lang:"Ruby", lic:"Proprietary", repo:"37signals/basecamp", official:"https://basecamp.com/" },

  { name:"Airtable",    cat:"prod",
    desc:"表格的外表，数据库的内核。",
    intro:"Airtable 是电子表格和数据库的混血：看着是表格，底下是结构化数据，网格、看板、日历、画廊多种视图随便切，还带自动化。不懂技术的人也能把一堆复杂数据管得井井有条。",
    features:[
      "数据库 + 电子表格",
      "多视图（网格/看板/日历）",
      "自动化",
      "团队协作",
      "数据想怎么管都行",
      "商业软件（有免费层），跨平台，数据管理"
    ],
    tags:["数据库","表格","数据"], lang:"JavaScript", lic:"Proprietary", repo:"airtable/airtable", official:"https://www.airtable.com/" },

  { name:"Confluence",  cat:"prod",
    desc:"Atlassian 家的团队知识库与维基。",
    intro:"Confluence 是 Atlassian 的团队知识库：文档、维基、项目说明，页面结构化管理，支持协作编辑。跟 Jira 是亲生搭配，Atlassian 体系里的知识管理就靠它。",
    features:[
      "团队知识库与维基",
      "结构化文档",
      "跟 Jira 配合最深",
      "协作编辑",
      "模板现成的多",
      "商业软件（Atlassian），跨平台，知识管理"
    ],
    tags:["知识库","文档","Atlassian"], lang:"Java", lic:"Proprietary", repo:"atlassian/confluence", official:"https://www.atlassian.com/software/confluence" },

  { name:"Slack",       cat:"prod",
    desc:"团队沟通靠频道，集成一大堆。",
    intro:"Slack 用频道把团队讨论分开装，私信、群组、文件共享、搜索都有，第三方集成和机器人挂一大堆。远程团队的沟通中枢，消息和工具汇到一个窗口里，团队通讯的主流就是它。",
    features:[
      "频道式团队通讯",
      "集成和机器人一大把",
      "私信与群组",
      "文件共享",
      "消息可搜",
      "商业软件（有免费层），跨平台，团队通讯"
    ],
    tags:["通讯","协作","集成"], lang:"JavaScript", lic:"Proprietary", repo:"slack/slack", official:"https://slack.com/" },

  { name:"Microsoft Teams", cat:"prod",
    desc:"微软的办公协作平台，聊天会议文件一体。",
    intro:"Microsoft Teams 把聊天、视频会议、文件共享、应用装进一个平台，和 Office 365 是一家人。企业做远程协作，尤其已经买了微软那套的，Teams 通常就是默认选项。",
    features:[
      "聊天、会议、文件",
      "跟 Office 365 深度绑定",
      "应用与机器人",
      "企业级协作",
      "视频会议",
      "商业软件（微软），跨平台，办公协作"
    ],
    tags:["协作","会议","微软"], lang:"C#", lic:"Proprietary", repo:"microsoft/teams", official:"https://www.microsoft.com/microsoft-365/microsoft-teams/" },

  { name:"Zoom",        cat:"prod",
    desc:"视频会议与网络研讨会，稳定是招牌。",
    intro:"Zoom 是视频会议和网络研讨会平台：高清视频、屏幕共享、录制、会议管理，网课、面试、客户会都能开。视频会议能普及到今天这样，它功劳最大，稳定性口碑也一直在线。",
    features:[
      "高清视频会议",
      "屏幕共享与录制",
      "网络研讨会",
      "会议管理",
      "稳定性口碑好",
      "商业软件（有免费层），跨平台，视频会议标准"
    ],
    tags:["视频会议","会议","远程"], lang:"C++", lic:"Proprietary", repo:"zoom/zoom", official:"https://zoom.us/" },

  { name:"Loom",        cat:"prod",
    desc:"录一段屏幕视频代替开会讲解。",
    intro:"Loom 干的是异步视频：按一下录屏加讲解，生成链接往 Slack 或文档里一贴，看的人自己安排时间。该解释一遍的事录成视频，会就少开几个。异步沟通加录屏讲解，它算代表。",
    features:[
      "异步视频消息",
      "录屏加讲解一键搞定",
      "发个链接就完事",
      "能替掉不少会",
      "跟 Slack 配合顺",
      "商业软件（有免费层），跨平台，异步沟通"
    ],
    tags:["视频","录屏","异步"], lang:"JavaScript", lic:"Proprietary", repo:"loom/loom", official:"https://www.loom.com/" },

  { name:"Google Workspace", cat:"prod",
    desc:"Gmail、Docs、Drive 的云端办公全家桶。",
    intro:"Google Workspace 是谷歌的办公全家桶：Gmail、Docs、Sheets、Slides、Drive、Meet，东西全在云上，一份文档多人同时编辑，换设备接着干。云端办公的默认答案。",
    features:[
      "Gmail、Docs、Sheets、Slides",
      "Drive 云存储",
      "Meet 视频会议",
      "实时协作编辑",
      "换设备接着办公",
      "商业软件（谷歌），跨平台，云端办公"
    ],
    tags:["办公","云端","谷歌"], lang:"JavaScript", lic:"Proprietary", repo:"googleworkspace/workspace", official:"https://workspace.google.com/" },

  { name:"Microsoft 365", cat:"prod",
    desc:"Word、Excel、PPT，办公套件的默认项。",
    intro:"Microsoft 365 就是 Word、Excel、PowerPoint、Outlook、OneDrive、Teams 打包加订阅。桌面办公的老资格，兼容性不用操心，企业和个人两头都用它。",
    features:[
      "Word、Excel、PowerPoint",
      "Outlook、OneDrive、Teams",
      "办公要什么有什么",
      "企业标准",
      "桌面 + 云",
      "商业软件（微软），跨平台，桌面办公标准"
    ],
    tags:["办公","套件","微软"], lang:"C++", lic:"Proprietary", repo:"microsoft/365", official:"https://www.microsoft.com/microsoft-365/" },

  { name:"Todoist",     cat:"prod",
    desc:"待办清单，打个句子它就懂日期优先级。",
    intro:"Todoist 是个人和团队的待办清单，输任务直接说人话，它自己拆出日期和优先级；标签、项目、提醒、重复任务都齐，多端同步。把待办管简单，它是个流行选择。",
    features:[
      "任务用自然语言写",
      "标签、项目、优先级",
      "团队与个人协作",
      "提醒与重复任务",
      "跨平台同步",
      "商业软件（有免费层），跨平台，待办清单"
    ],
    tags:["待办","清单","自然语言"], lang:"Swift", lic:"Proprietary", repo:"todoist/todoist", official:"https://todoist.com/" },

  { name:"Tally",       cat:"prod",
    desc:"无代码做表单问卷，够用就好。",
    intro:"Tally 是无代码的表单问卷工具：表单、问卷、报名、调查，拖几下就出来，支持条件逻辑和结果分析。不写代码也能正经收数据，表单工具里的轻量选手。",
    features:[
      "无代码表单与问卷",
      "条件逻辑",
      "数据分析",
      "报名、调查",
      "轻快，不折腾",
      "商业软件（有免费层），跨平台，表单工具"
    ],
    tags:["表单","问卷","无代码"], lang:"JavaScript", lic:"Proprietary", repo:"tallyso/tally", official:"https://tally.so/" },

  { name:"Nginx",       cat:"sys",
    desc:"高并发 Web 服务器兼反向代理。",
    intro:"Nginx 是高并发、低内存的 Web 服务器与反向代理，静态文件、反代、负载均衡都能干，TLS 也在它这终止。互联网基础设施里到处是它，海量流量从它上面过。Web 服务器这块，它是最常见的那个。",
    features:[
      "高性能 Web 服务器",
      "反向代理与负载均衡",
      "高并发、低内存",
      "静态文件服务",
      "TLS 终止",
      "开源（BSD-2-Clause），跨平台，Web 服务器标准"
    ],
    tags:["Web服务器","代理","高并发"], lang:"C", lic:"BSD-2-Clause", repo:"nginx/nginx" },

  { name:"Apache",      cat:"sys",
    desc:"老牌 Web 服务器，模块化配置。",
    intro:"Apache HTTP Server 是 Web 服务器的元老，模块化架构、.htaccess 配置，历史几十年。企业网站用它的一大把，功能全，社区也大。新栈常配 Nginx，但老牌稳定这一头它不吃亏。",
    features:[
      "经典 Web 服务器",
      "模块随插随用",
      ".htaccess 配置",
      "稳，企业级",
      "社区庞大",
      "开源（Apache-2.0），跨平台，Web 服务器"
    ],
    tags:["Web服务器","模块","经典"], lang:"C", lic:"Apache-2.0", repo:"apache/httpd" },

  { name:"Elasticsearch", cat:"sys",
    desc:"分布式全文搜索与分析引擎。",
    intro:"Elasticsearch 基于 Lucene，做分布式搜索与分析：全文搜索、日志分析、实时监控，查询走 REST API。搜日志、搜数据的基础设施，这一领域它就是标准。",
    features:[
      "分布式搜索",
      "全文检索在行",
      "日志分析",
      "实时监控",
      "REST API",
      "开源（AGPL-3.0），跨平台，搜索引擎"
    ],
    tags:["搜索","日志","分布式"], lang:"Java", lic:"AGPL-3.0", repo:"elastic/elasticsearch" },

  { name:"Kafka",       cat:"sys",
    desc:"高吞吐的事件流平台，数据管道标配。",
    intro:"Apache Kafka 是分布式事件流平台：消息队列、日志聚合、流处理，分区加副本撑吞吐和可靠，数据可持久化回放。大数据和实时数据管道的标配基础设施。",
    features:[
      "分布式事件流",
      "消息队列",
      "流处理",
      "高吞吐、可持久化",
      "分区、副本机制撑吞吐",
      "开源（Apache-2.0），跨平台，事件流平台"
    ],
    tags:["消息队列","流处理","分布式"], lang:"Java", lic:"Apache-2.0", repo:"apache/kafka" },

  { name:"RabbitMQ",    cat:"sys",
    desc:"AMQP 消息队列，模式多，成熟。",
    intro:"RabbitMQ 走 AMQP 协议，做企业级消息队列：多种消息模式、灵活路由、持久化，客户端语言覆盖一大圈。任务队列和异步通信要选成熟方案，它排前面。",
    features:[
      "企业级消息队列",
      "AMQP 协议",
      "消息模式多，路由灵活",
      "持久化",
      "主流语言都有客户端",
      "开源（MPL-2.0），跨平台，消息队列"
    ],
    tags:["消息队列","AMQP","企业"], lang:"Erlang", lic:"MPL-2.0", repo:"rabbitmq/rabbitmq-server" },

  { name:"systemd",     cat:"sys",
    desc:"Linux 的 init，服务日志一把抓。",
    intro:"systemd 是现代 Linux 发行版的默认 init，进程、服务、日志、网络、挂载统归它管，systemctl 一行命令起停服务。爱它嫌它的人都不少，但今天管 Linux 系统，绕不开 systemd。",
    features:[
      "系统初始化与进程管理",
      "systemctl 管服务",
      "日志（journald）",
      "网络、挂载管理",
      "现代 Linux 标准",
      "开源（LGPL-2.1），Linux，系统管理核心"
    ],
    tags:["init","进程管理","Linux"], lang:"C", lic:"LGPL-2.1", repo:"systemd/systemd" },

  { name:"OpenSSH",     cat:"sys",
    desc:"SSH 的开源实现，远程登录与传输。",
    intro:"OpenSSH 是 SSH 协议的开源实现：安全远程登录、scp/sftp 传文件、端口转发和隧道，认证走密钥。Unix 系统几乎出厂就带，安全远程访问的地基就是它。",
    features:[
      "安全远程登录",
      "文件传输（scp/sftp）",
      "端口转发与隧道",
      "密钥认证",
      "Unix 系统标配",
      "开源（BSD），跨平台，安全远程访问"
    ],
    tags:["SSH","远程","安全"], lang:"C", lic:"BSD", repo:"openssh/openssh-portable" },

  { name:"nftables",    cat:"sys",
    desc:"iptables 的现代替代，配置更利落。",
    intro:"nftables 是现代 Linux 的防火墙与包过滤框架，接班 iptables：表、链、集合一套模型，规则写起来利落，性能也好一截。现代 Linux 配防火墙，它已是标准。",
    features:[
      "现代 Linux 防火墙",
      "替代 iptables",
      "集合、链、表",
      "规则写起来短",
      "性能更好",
      "开源（GPL-2.0），Linux，防火墙"
    ],
    tags:["防火墙","包过滤","Linux"], lang:"C", lic:"GPL-2.0", repo:"", official:"https://www.netfilter.org/projects/nftables/index.html"},

  { name:"firewalld",   cat:"sys",
    desc:"动态调规则的 Linux 防火墙守护。",
    intro:"firewalld 是 Linux 的防火墙守护进程，底下是 nftables 或 iptables，上面按区域管规则：网络环境一换，策略跟着换，改规则不断连接。RHEL 系的默认防火墙，企业 Linux 常见。",
    features:[
      "Linux 防火墙守护",
      "动态区域管理",
      "改规则不断线",
      "底层用 nftables",
      "RHEL 默认",
      "开源（GPL-2.0），Linux，防火墙"
    ],
    tags:["防火墙","守护","区域"], lang:"C", lic:"GPL-2.0", repo:"firewalld/firewalld" },

  { name:"journald",    cat:"sys",
    desc:"systemd 的日志系统，存的是二进制。",
    intro:"journald 是 systemd 带的日志守护，系统日志收进来存成二进制，能落盘持久化，journalctl 一查一个准。现代 Linux 上排查问题，看日志这一步基本就是它。",
    features:[
      "系统日志收集",
      "日志存成二进制",
      "journalctl 查询",
      "持久化",
      "跟 systemd 一体",
      "开源（LGPL-2.1），Linux，日志管理"
    ],
    tags:["日志","守护","systemd"], lang:"C", lic:"LGPL-2.1", repo:"systemd/systemd" },

  { name:"curl",        cat:"net",
    desc:"命令行进网络取数据，协议一大把。",
    intro:"curl 是在命令行进网络取数据的工具，HTTP、HTTPS、FTP、SFTP 几十种协议都支持，下载、上传、测接口全靠它。脚本里要发个请求，第一反应基本都是 curl。",
    features:[
      "命令行传输工具",
      "支持 HTTP/HTTPS/FTP 等",
      "下载、上传、接口测试",
      "脚本里随手就用",
      "跨平台",
      "开源（curl license），跨平台，传输标准"
    ],
    tags:["传输","下载","命令行"], lang:"C", lic:"curl", repo:"curl/curl" },

  { name:"wget",        cat:"net",
    desc:"命令行下载，断点续传，还能整站镜像。",
    intro:"wget 是 GNU 的命令行下载工具，HTTP、FTP 都下，断点续传、递归抓整站做镜像都行。批量拉文件、镜像网站这类活，老牌方案就是它。",
    features:[
      "命令行下载",
      "HTTP、FTP 支持",
      "断点续传",
      "递归抓整站",
      "批量拉文件顺手",
      "开源（GPL-3.0），跨平台，下载工具"
    ],
    tags:["下载","断点","递归"], lang:"C", lic:"GPL-3.0", repo:"", official:"https://www.gnu.org/software/wget/" },

  { name:"netcat",      cat:"net",
    desc:"网络调试的瑞士军刀，端口收发都行。",
    intro:"netcat（nc）被叫作网络的瑞士军刀：监听端口、收发 TCP/UDP、临时起个简单服务器、调网络排障，一小段命令就能凑出传输通道。网络调试和临时传文件，老手还是先掏它。",
    features:[
      "网络瑞士军刀",
      "端口监听与传输",
      "起个简易 TCP/UDP 服务器",
      "网络调试",
      "临时传个文件",
      "开源（BSD），跨平台，网络工具"
    ],
    tags:["端口","TCP","调试"], lang:"C", lic:"BSD", repo:"", official:"https://en.wikipedia.org/wiki/Netcat"},

  { name:"ping",        cat:"net",
    desc:"网络通不通，先 ping 一下",
    intro:"ping 发 ICMP 回显请求，测主机可达性和延迟，顺带看丢包。网络一出问题，多数人先敲的就是它，简单直接，每个系统都带。连通性测试的标准命令，没有悬念。",
    features:[
      "网络连通性测试",
      "ICMP 回显",
      "测试延迟与丢包",
      "排障第一站",
      "跨平台",
      "开源（GPL-2.0），跨平台，连通性测试"
    ],
    tags:["连通性","ICMP","测试"], lang:"C", lic:"GPL-2.0", repo:"iputils/iputils" },

  { name:"traceroute",  cat:"net",
    desc:"逐跳显示数据包走的路线与延迟。",
    intro:"traceroute 靠递增 TTL 逐跳探测，把数据包经过的每一跳路由器和延迟列出来。网络路径不对、某一跳卡了，用它直接定位到是哪一跳。排查网络路径与瓶颈的标准工具。",
    features:[
      "网络路径跟踪",
      "TTL 递增逐跳探",
      "每跳延迟和瓶颈都在列",
      "排查网络路径",
      "跨平台",
      "开源（GPL-2.0），跨平台，路径跟踪"
    ],
    tags:["路径","逐跳","跟踪"], lang:"C", lic:"GPL-2.0", repo:"", official:"https://traceroute.sourceforge.net/"},

  { name:"dig",         cat:"net",
    desc:"DNS 查询工具，输出完整响应。",
    intro:"dig 是 DNS 查询的标准工具，能查 A、AAAA、MX、TXT 等记录，输出完整的 DNS 响应。比 nslookup 灵活，排查 DNS 问题人们先拿它开刀。",
    features:[
      "查询 DNS 记录",
      "A、AAAA、MX、TXT 等",
      "输出完整响应",
      "调试 DNS 顺手",
      "参数灵活",
      "开源（BSD），跨平台，DNS 查询"
    ],
    tags:["DNS","查询","调试"], lang:"C", lic:"BSD", repo:"ISC-projects/bind9" },

  { name:"tcpdump",     cat:"net",
    desc:"命令行抓包工具，网络协议分析。",
    intro:"tcpdump 在命令行捕获并显示网络数据包，支持 BPF 过滤表达式。网络协议分析的老牌标准工具，排查网络问题通常先把它架起来。",
    features:[
      "命令行抓包",
      "捕获与显示数据包",
      "BPF 过滤表达式",
      "网络协议分析",
      "排查网络问题顺手",
      "开源（BSD），跨平台，抓包工具"
    ],
    tags:["抓包","协议","过滤"], lang:"C", lic:"BSD", repo:"the-tcpdump-group/tcpdump" },

  { name:"WireGuard",   cat:"net",
    desc:"新一代 VPN 协议，内核态实现。",
    intro:"WireGuard 是新一代 VPN 协议，代码放进内核，用现代密码学。配置简单，性能不错，如今新建 VPN 大多选它。",
    features:[
      "新一代 VPN 协议",
      "内核态实现",
      "使用现代密码学",
      "配置简单",
      "性能不错",
      "开源（GPL-2.0），跨平台，VPN"
    ],
    tags:["VPN","加密","内核"], lang:"C", lic:"GPL-2.0", repo:"WireGuard/wireguard-linux", official:"https://www.wireguard.com/" },

  { name:"OpenVPN",     cat:"net",
    desc:"老牌企业级 VPN，远程访问常用。",
    intro:"OpenVPN 基于 TLS/SSL，是一款老牌企业级 VPN，路由与防火墙的支持方式多种。企业远程访问常用它，跨平台，不少公司至今仍在跑。",
    features:[
      "企业级 VPN",
      "基于 TLS/SSL",
      "支持多种路由与防火墙",
      "企业远程访问常用",
      "跨平台",
      "开源（LGPL-2.1），跨平台，企业 VPN"
    ],
    tags:["VPN","企业","TLS"], lang:"C", lic:"LGPL-2.1", repo:"OpenVPN/OpenVPN" },

  { name:"iperf3",      cat:"net",
    desc:"网络带宽测试工具，TCP/UDP。",
    intro:"iperf3 测两端之间的 TCP/UDP 带宽、延迟和丢包，给出详细报告。网络性能测试的常用工具，带宽瓶颈出在哪，测一下就清楚。",
    features:[
      "网络带宽测试",
      "TCP/UDP 测试",
      "顺带测延迟与丢包",
      "输出详细报告",
      "排查带宽瓶颈",
      "开源（BSD），跨平台，带宽测试"
    ],
    tags:["带宽","性能","测试"], lang:"C", lic:"BSD", repo:"esnet/iperf" },

  { name:"nslookup",    cat:"net",
    desc:"DNS 查询命令，简单直接。",
    intro:"nslookup 查域名对应的 IP 和 DNS 服务器信息，简单直接。多数系统自带，核对一下域名解析，敲几个字就够。",
    features:[
      "快速查 DNS",
      "域名与 IP 查询",
      "DNS 服务器信息",
      "多数系统自带",
      "免安装",
      "开源（BSD），跨平台，DNS 查询"
    ],
    tags:["DNS","查询","命令"], lang:"C", lic:"BSD", repo:"ISC-projects/bind9" },

  { name:"ip",          cat:"net",
    desc:"iproute2 的网络配置与监控命令。",
    intro:"ip 来自 iproute2 套件，负责 Linux 的网络配置与监控：管接口、地址、路由和策略路由，接替了老的 ifconfig 和 route。如今在 Linux 上配网络，标准做法就是它。",
    features:[
      "Linux 网络配置",
      "接口、路由、地址管理",
      "策略路由",
      "替代 ifconfig/route",
      "网络管理标准命令",
      "开源（GPL-2.0），Linux，网络管理"
    ],
    tags:["网络","路由","Linux"], lang:"C", lic:"GPL-2.0", repo:"iproute2/iproute2" },

  { name:"DaVinci Resolve", cat:"media",
    desc:"剪辑、调色、音频、特效一个软件做完。",
    intro:"DaVinci Resolve 把剪辑、调色、音频和特效装进一个软件，影视工业级调色是它的核心。免费版已经够用，不少影视后期就在这上面完成。",
    features:[
      "专业视频剪辑",
      "影视级调色",
      "音频与特效",
      "从剪辑到成片一个软件跑完",
      "免费版已经够用",
      "商用（免费+Studio），跨平台，专业视频"
    ],
    tags:["视频","调色","专业"], lang:"C++", lic:"Proprietary", repo:"blackmagicdesign/DaVinci-Resolve-Studio", official:"https://www.blackmagicdesign.com/products/davinciresolve" },

  { name:"Shotcut",      cat:"media",
    desc:"开源视频编辑器，跨平台。",
    intro:"Shotcut 是开源跨平台的视频编辑器，多轨剪辑、特效、滤镜、音频都有，文件打开直接剪，没有导入这一步。免费、没水印，日常剪辑够用。",
    features:[
      "开源视频编辑器",
      "多轨剪辑",
      "特效与滤镜",
      "打开文件直接剪，免导入",
      "免费无水印",
      "开源（GPL-3.0），跨平台，视频编辑"
    ],
    tags:["视频","编辑","开源"], lang:"C++", lic:"GPL-3.0", repo:"mltframework/shotcut" },

  { name:"ffmpeg",      cat:"media",
    desc:"音视频处理瑞士军刀，命令行。",
    intro:"ffmpeg 用命令行做转码、剪辑、压缩、流媒体、提取音轨，是音视频界的瑞士军刀。事实标准，几乎所有视频软件底层都靠它。",
    features:[
      "音视频处理",
      "转码、剪辑、压缩",
      "流媒体、提取音轨",
      "命令行驱动一切",
      "视频软件底层都靠它",
      "开源（LGPL-2.1），跨平台，音视频核心"
    ],
    tags:["音视频","转码","命令行"], lang:"C", lic:"LGPL-2.1", repo:"FFmpeg/FFmpeg" },

  { name:"GStreamer",   cat:"media",
    desc:"多媒体处理框架，流式管道。",
    intro:"GStreamer 把编码、转码、流媒体、采集拆成管道各环节来处理音视频流。Linux 多媒体系统的框架层，不少东西都架在它上面。",
    features:[
      "多媒体处理框架",
      "管道架构",
      "编码、转码、流媒体",
      "音视频采集",
      "Linux 核心框架",
      "开源（LGPL-2.1），跨平台，多媒体框架"
    ],
    tags:["多媒体","框架","流"], lang:"C", lic:"LGPL-2.1", repo:"GStreamer/gstreamer" },

  { name:"mp3gain",     cat:"media",
    desc:"音频响度归一化，批量处理。",
    intro:"mp3gain 批量分析 MP3/OGG 的响度并调到 ReplayGain 标准，切歌时音量不再忽大忽小。做响度归一化常用它。",
    features:[
      "音频响度归一化",
      "批量处理",
      "ReplayGain 标准",
      "消除音量不均",
      "MP3/OGG 支持",
      "开源（GPL-2.0），跨平台，响度管理"
    ],
    tags:["音频","响度","归一化"], lang:"C", lic:"GPL-2.0", repo:"", official:"http://mp3gain.sourceforge.net/"},

  { name:"ImageMagick", cat:"media",
    desc:"图像处理瑞士军刀，命令行。",
    intro:"ImageMagick 缩放、裁剪、格式转换、滤镜、合成全靠命令行。图像处理的老牌工具，大量网站的图片处理和自动化管线都跑在它上面。",
    features:[
      "图像处理",
      "缩放、裁剪、格式转换",
      "滤镜与合成",
      "命令行搞定全套",
      "网站与自动化",
      "开源（Apache-2.0），跨平台，图像处理"
    ],
    tags:["图像","处理","命令行"], lang:"C", lic:"Apache-2.0", repo:"ImageMagick/ImageMagick" },

  { name:"IINA",        cat:"media",
    desc:"macOS 现代视频播放器，基于 mpv。",
    intro:"IINA 用 mpv 做引擎，专为 macOS 设计，交互原生，支持手势、触控板和字幕。Mac 上看视频，不少人直接把它当默认播放器。",
    features:[
      "macOS 现代播放器",
      "基于 mpv 引擎",
      "手势与触控板",
      "字幕支持",
      "原生 macOS 设计",
      "开源（GPL-3.0），macOS，视频播放"
    ],
    tags:["播放器","macOS","mpv"], lang:"Swift", lic:"GPL-3.0", repo:"iina/iina" },

  { name:"Kodi",        cat:"media",
    desc:"开源媒体中心，数字娱乐中枢。",
    intro:"Kodi 管理视频、音乐、照片和直播电视，插件和皮肤随意装，把设备变成家庭娱乐中枢。做媒体中心，它是老面孔。",
    features:[
      "开源媒体中心",
      "视频、音乐、照片、直播",
      "插件与皮肤",
      "家庭娱乐中枢",
      "跨设备",
      "开源（GPL-2.0），跨平台，媒体中心"
    ],
    tags:["媒体中心","娱乐","开源"], lang:"C++", lic:"GPL-2.0", repo:"xbmc/xbmc" },

  { name:"Plex",        cat:"media",
    desc:"个人媒体服务器，多端播放。",
    intro:"Plex 把本地影音库收在一起集中管理，按需转码，各个端都能播，还支持远程访问。自建影音库，很多人第一步是先架个 Plex。",
    features:[
      "个人媒体服务器",
      "影音库集中管理",
      "转码与多端播放",
      "远程访问",
      "体验做得细致",
      "商用（免费+付费），跨平台，媒体服务器"
    ],
    tags:["媒体服务器","影音","转码"], lang:"C++", lic:"Proprietary", repo:"plexinc/pms", official:"https://www.plex.tv/" },

  { name:"Emby",        cat:"media",
    desc:"个人媒体服务器，Plex 替代。",
    intro:"Emby 的玩法和 Plex 相近：管影音库、转码、多端播放，外加插件生态。服务端有开源版可选，常被拿来当 Plex 的替代。",
    features:[
      "个人媒体服务器",
      "影音库管理",
      "转码与多端",
      "插件与社区",
      "开源服务器版",
      "商用+开源，跨平台，媒体服务器"
    ],
    tags:["媒体服务器","影音","开源"], lang:"C#", lic:"Proprietary", repo:"emby/emby", official:"https://emby.media/" },

  { name:"Aegisub",     cat:"media",
    desc:"专业字幕编辑器，开源。",
    intro:"Aegisub 做字幕翻译、时间轴、样式和卡拉OK 效果，常见字幕格式都支持。字幕组的常用家伙，专业字幕制作经常见到它。",
    features:[
      "专业字幕编辑",
      "翻译、时间轴、样式",
      "卡拉OK 效果",
      "多种字幕格式",
      "字幕组常用",
      "开源（GPL-2.0），跨平台，字幕编辑"
    ],
    tags:["字幕","编辑","时间轴"], lang:"C++", lic:"GPL-2.0", repo:"Aegisub/Aegisub" },

  { name:"Subtitle Edit", cat:"media",
    desc:"字幕编辑与翻译工具，多语言。",
    intro:"Subtitle Edit 管字幕编辑和翻译，格式支持多种，能从视频里 OCR 出字幕，能调时间轴，还带翻译辅助和多语言界面。个人做字幕或团队协作都用得上。",
    features:[
      "字幕编辑与翻译",
      "多种字幕格式",
      "OCR 识别",
      "时间轴调整",
      "多语言界面",
      "开源（GPL-2.0），Windows，字幕处理"
    ],
    tags:["字幕","翻译","OCR"], lang:"C#", lic:"GPL-2.0", repo:"SubtitleEdit/subtitleedit" },

  { name:"Traefik",     cat:"host",
    desc:"云原生反向代理与负载均衡。",
    intro:"Traefik 是云原生部署的入口：反向代理、负载均衡、API 网关都能做，后端自动发现，HTTPS 证书靠 Let's Encrypt 自动申请，路由跟着容器走。",
    features:[
      "云原生反向代理",
      "负载均衡",
      "自动发现后端",
      "Let's Encrypt 自动 HTTPS",
      "API 网关",
      "开源（MIT），容器，反向代理"
    ],
    tags:["反向代理","容器","HTTPS"], lang:"Go", lic:"MIT", repo:"traefik/traefik" },

  { name:"Gitea",       cat:"host",
    desc:"轻量自托管 Git 平台，快速。",
    intro:"Gitea 用 Go 写，轻量的自托管 Git 平台，资源占用很低，PR、Issue、CI、Wiki 齐全，一台机器就能跑起来。不少团队的自建代码平台就是它。",
    features:[
      "轻量自托管 Git",
      "Pull Request、Issue",
      "CI 集成",
      "Wiki",
      "资源占用极低",
      "开源（MIT），自托管，Git 平台"
    ],
    tags:["Git","自托管","轻量"], lang:"Go", lic:"MIT", repo:"go-gitea/gitea" },

  { name:"Forgejo",     cat:"host",
    desc:"Gitea 社区分支，去中心化。",
    intro:"Forgejo 是 Gitea 的社区分支，由去中心化社区治理，专注长期维护。功能和 Gitea 一致，PR、Issue、CI、Wiki 都在。",
    features:[
      "Gitea 社区分支",
      "去中心化治理",
      "Pull Request、Issue",
      "CI 集成",
      "长期维护",
      "开源（MIT），自托管，Git 平台"
    ],
    tags:["Git","社区","自托管"], lang:"Go", lic:"MIT", repo:"", official:"https://forgejo.org/"},

  { name:"Gogs",        cat:"host",
    desc:"简单自托管 Git 服务，自举。",
    intro:"Gogs 同样用 Go 写，功能聚焦、部署简单，PR、Issue 和 Webhook 支持，项目本身就架在 Gogs 上。自托管 Git 的轻量选择，Gitea 就是从它分出去的。",
    features:[
      "简单自托管 Git",
      "项目自己架自己",
      "Pull Request、Issue",
      "Webhook",
      "部署简单",
      "开源（MIT），自托管，Git 服务"
    ],
    tags:["Git","自托管","简单"], lang:"Go", lic:"MIT", repo:"gogs/gogs" },

  { name:"MinIO",       cat:"host",
    desc:"高性能 S3 兼容对象存储。",
    intro:"MinIO 用 Go 编写，S3 兼容的自托管对象存储，纠删码、版本控制、加密都支持，很多人拿它替代 S3。",
    features:[
      "S3 兼容对象存储",
      "纠删码",
      "版本控制",
      "加密",
      "替代 S3",
      "开源（AGPL-3.0），自托管，对象存储"
    ],
    tags:["对象存储","S3","自托管"], lang:"Go", lic:"AGPL-3.0", repo:"minio/minio" },

  { name:"Filebrowser", cat:"host",
    desc:"轻量 Web 文件管理器，自托管。",
    intro:"Filebrowser 让你在浏览器里管文件：上传下载、预览、给用户配权限，单二进制就能部署。自托管文件管理，它算最省事的一类。",
    features:[
      "Web 文件管理器",
      "上传下载",
      "文件预览",
      "用户权限",
      "单二进制部署",
      "开源（MIT），自托管，文件管理"
    ],
    tags:["文件管理","Web","自托管"], lang:"Go", lic:"MIT", repo:"filebrowser/filebrowser" },

  { name:"Cloudreve",   cat:"host",
    desc:"自托管网盘，存储后端多种。",
    intro:"Cloudreve 是自托管网盘，存储后端可用本地、S3 或 WebDAV，文件分享、在线预览、用户管理一应俱全。",
    features:[
      "自托管网盘",
      "本地、S3、WebDAV",
      "文件分享",
      "在线预览",
      "用户管理",
      "开源（AGPL-3.0），自托管，网盘"
    ],
    tags:["网盘","存储","自托管"], lang:"Go", lic:"AGPL-3.0", repo:"Cloudreve/Cloudreve" },

  { name:"Harbor",      cat:"host",
    desc:"企业级容器镜像仓库，CNCF。",
    intro:"Harbor 托管在 CNCF 旗下，面向企业场景的容器镜像仓库：镜像管理、漏洞扫描、复制、权限和审计日志都是现成的。",
    features:[
      "企业级镜像仓库",
      "漏洞扫描",
      "镜像复制",
      "权限与审计",
      "CNCF 托管",
      "开源（Apache-2.0），自托管，镜像仓库"
    ],
    tags:["镜像仓库","容器","CNCF"], lang:"Go", lic:"Apache-2.0", repo:"goharbor/harbor" },

  { name:"Rancher",     cat:"host",
    desc:"Kubernetes 管理平台，多集群。",
    intro:"Rancher 统一管理多个 K8s 集群，用户、权限、应用部署都在一处，企业做 K8s 运维，不用在各集群控制台之间来回跑。",
    features:[
      "K8s 管理平台",
      "多集群管理",
      "用户与权限",
      "应用部署",
      "运维集中在一处",
      "开源（Apache-2.0），自托管，K8s 管理"
    ],
    tags:["K8s","管理","多集群"], lang:"Go", lic:"Apache-2.0", repo:"rancher/rancher" },

  { name:"Loki",        cat:"host",
    desc:"轻量日志聚合系统，Grafana 出品。",
    intro:"Loki 是 Grafana 一系的日志聚合方案：只给日志打标签建索引，不解析日志内容，成本低。查询用的 LogQL 与 PromQL 兼容，常被用来替代 Elasticsearch 那套日志链路。",
    features:[
      "轻量日志聚合",
      "标签索引",
      "不解析日志、低成本",
      "LogQL 查询",
      "Grafana 同一生态",
      "开源（AGPL-3.0），自托管，日志聚合"
    ],
    tags:["日志","聚合","Grafana"], lang:"Go", lic:"AGPL-3.0", repo:"grafana/loki" },

  { name:"Telegraf",    cat:"host",
    desc:"轻量指标采集代理，InfluxData 维护。",
    intro:"Telegraf 由 InfluxData 维护，是个轻量指标采集代理，300+ 插件覆盖主机、数据库、云服务，输出端能送进 InfluxDB、Prometheus 等多种后端。",
    features:[
      "轻量指标采集",
      "300+ 插件",
      "主机、数据库、云服务",
      "输出到多后端",
      "InfluxData 维护",
      "开源（MIT），自托管，指标采集"
    ],
    tags:["指标","采集","代理"], lang:"Go", lic:"MIT", repo:"influxdata/telegraf" },

  { name:"Vault",       cat:"host",
    desc:"密钥与敏感数据管理，加密。",
    intro:"Vault 管密钥和敏感数据：动态签发凭证，自带加密、凭证租约、审计日志和多因素认证，做密钥体系时常用它。",
    features:[
      "密钥管理",
      "动态凭证",
      "加密",
      "租约与审计",
      "多因素认证",
      "开源（MPL-2.0），自托管，密钥管理"
    ],
    tags:["密钥","加密","凭证"], lang:"Go", lic:"MPL-2.0", repo:"hashicorp/vault" },

  { name:"Consul",      cat:"host",
    desc:"服务发现与配置管理，KV 存储。",
    intro:"Consul 负责服务注册、健康检查和 KV 配置存储，支持多数据中心，也能通过 DNS 访问。微服务架构里做服务发现，它是常见组件。",
    features:[
      "服务发现",
      "健康检查",
      "KV 存储",
      "多数据中心",
      "DNS 接口",
      "开源（MPL-2.0），自托管，服务发现"
    ],
    tags:["服务发现","配置","多数据中心"], lang:"Go", lic:"MPL-2.0", repo:"hashicorp/consul" },
];
// 为每个精选条目赋索引，详情弹窗用来查条目
DATA.forEach((d,i)=>d._i=i);

/* ===== 小众优选：冷门但精悍的小众工具（140 条，同样是人工挑选，可点开看详细介绍） ===== */
