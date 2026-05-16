# Vietnamese PDF Dictionary (Zotero 插件)

一个 Zotero 7 插件，在 PDF 阅读器侧边栏中提供越南语离线词典查询功能。

## 功能特性

- **离线越南语词典**：内置越南语词典数据，无需网络即可查询
- **精确匹配**：输入越南语单词，显示完整释义（英文 + 中文）
- **模糊搜索**：支持前缀匹配、包含匹配、编辑距离匹配
- **反查功能**：通过英文或中文释义反向查找越南语单词
- **发音标注**：显示 IPA 音标及地区标注
- **汉喃字/汉越音**：显示对应的汉喃字和汉越音读法

## 安装

1. 从 [Releases](https://github.com/Linh061/zotero-vietnamese-pdfdict/releases) 下载最新的 `.xpi` 文件
2. 在 Zotero 中打开 **工具 → 插件**
3. 将 `.xpi` 文件拖入插件管理器窗口
4. 重启 Zotero

## 使用方法

1. 在 Zotero 中打开一个 PDF 文档
2. 在右侧边栏中点击 **Việt** 标签页
3. 在搜索框中输入越南语单词，按回车或点击"查词"按钮
4. 查看查询结果

### 查询示例

- 输入 `học` → 显示完整词条（英文释义 + 中文释义 + 发音 + 汉喃字）
- 输入 `ho` → 模糊匹配结果列表（如 `học`, `hỏi`, `hòn` 等）
- 输入 `study` → 反查结果（显示包含 "study" 释义的越南语单词）

## 词典数据

词典数据来源于 [vietnamese-dictionary](https://github.com/1ec5/vietnamese-dictionary) 项目，包含：

- 越南语单词及其词性
- 英文释义（glosses）
- 中文释义（glosses_zh）
- IPA 发音标注
- 汉喃字（chữ Hán Nôm）
- 汉越音（Hán Việt readings）

## 开发

### 环境要求

- Node.js >= 18
- npm

### 构建

```bash
# 安装依赖
npm install

# 构建插件
npm run build

# 构建产物位于 build/ 目录
```

### 项目结构

```
src/
├── addon.ts              # 插件主入口
├── hooks.ts              # 生命周期钩子（onStartup, onMainWindowLoad 等）
├── index.ts              # 启动脚本
├── elements/
│   ├── base.ts           # 自定义元素基类（PluginCEBase）
│   └── dictPanel.ts      # 词典面板组件
├── extras/
│   └── customElements.ts # 自定义元素注册
├── modules/
│   ├── tabpanel.ts       # 阅读器标签页注册
│   ├── menu.ts           # 菜单注册
│   ├── preferenceWindow.ts # 偏好设置窗口
│   └── services/         # 翻译服务（Google Translate 等）
└── utils/                # 工具函数
```

## 许可证

AGPL-3.0-or-later
