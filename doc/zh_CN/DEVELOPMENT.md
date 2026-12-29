# 开发说明

[English](../en/DEVELOPMENT.md) | [日本語](../ja/DEVELOPMENT.md) | [Deutsch](../de/DEVELOPMENT.md) | [Français](../fr/DEVELOPMENT.md) | 简体中文 | [Italiano](../it/DEVELOPMENT.md)

## 项目概述
这是一个 Thunderbird 插件，集成了 Google 的 Gemini AI 来在发送前审查电子邮件。

## 架构

### 组件交互流程
1. 用户在 Thunderbird 中撰写电子邮件
2. 用户点击撰写工具栏中的 "Gemini Mail Review" 按钮
3. `popup.js` 打开模板选择器和提示编辑器；用户明确启动分析
4. 加载项应用配置的隐私过滤器来准备请求；如果启用了预览（默认），会在发送前显示预览
5. 用户批准后，请求才会发送到已配置的 Gemini 端点，结构化审阅结果以纯文本显示。这些措施可以降低风险，但不能防止提示注入，也不能保证 AI 结果准确。

通过 `generationConfig.responseSchema` 要求 Gemini 返回包含 `review`、`revisedBody` 和 `revisionNeeded` 的 JSON，并在显示或缓存前验证响应。结果操作使用 Thunderbird 的 `compose.sendMessage` 和 `compose.setComposeDetails` API（最低版本分别为 TB 90 和 TB 74）。仅向 `setComposeDetails` 提交正文；发送需要 `compose.send` 权限。每项操作前都会比较撰写内容快照。如果隐私处理改变了正文，或 HTML 中包含图像或链接，将禁用应用建议。HTML 建议会作为文本转义。架构版本 4 会清除旧缓存条目和标签页哈希。

### 文件结构
```
├── manifest.json          # 扩展清单
├── background.js          # 后台脚本（最小化）
├── crypto-utils.js        # 本地加密工具
├── popup.html/css/js      # 主审查界面
├── options.html/css/js    # 设置页面
├── icons/                 # 扩展图标
├── scripts/               # 版本和发布实用程序
├── tests/                 # Node.js 自动化测试
├── package.json           # 项目元数据
├── README.md              # 用户文档
├── USAGE.md               # 使用指南
└── DEVELOPMENT.md         # 本文件
```

## 安全考虑

### 已实施的安全措施

1. **API 密钥保护**
   - 存储在 browser.storage.local 中（其他扩展无法访问）
   - 通过 HTTP 头发送，而非 URL 参数
   - 除了发送到 Google API 外从不记录或传输
   - 使用前验证端点；API 密钥的有效性最终由 Google 检查

2. **内容清理**
   - 最大内容长度：10,000 字符
   - 删除潜在的注入模式：
     - 指令标签：`[INST]`、`[/INST]`
     - 系统标签：`<<SYS>>`、`<</SYS>>`
     - 行首的 Markdown 标题
     - 代码块分隔符
     - 水平线

3. **类型安全**
   - 处理各种收件人格式（数组/字符串）
   - 全程采用防御性编程
   - 全面的错误处理

## API 集成

### 可配置的 Gemini API 端点

该插件支持可配置的 API 端点，允许用户选择不同的 Gemini 模型：

**默认端点：**
```
https://generativelanguage.googleapis.com/v1/models/gemini-3.5-flash-lite:generateContent
```

请在设置中选择模型，或输入包含 Google [Gemini API 模型目录](https://ai.google.dev/gemini-api/docs/models)中可用模型 ID 的自定义端点。内置选项为 `gemini-3.5-flash-lite`（默认）和 `gemini-3.8-flash`；模型与端点会保持同步。`gemini-2.5-flash` 仅用于识别并迁移旧设置。

用户可以在选项页面配置端点。如果未设置自定义端点，将自动使用默认端点（gemini-3.5-flash-lite）。
启动时只会迁移与旧默认端点（`gemini-2.5-flash`）完全匹配的设置，且仅迁移一次；自定义端点和其他设置会保留。缓存键包含当前端点，因此不会重复使用其他模型的结果；没有端点信息的旧缓存也会忽略。

### 自定义提示模板

该插件支持最多 3 个用户可配置的自定义提示模板：

**功能：**
- 每个模板都有名称和内容
- 模板名称显示在弹出窗口 UI 中以便轻松选择
- 用户可以在分析电子邮件前选择和编辑模板
- 模板存储在 browser.storage.local 中
- 提示会添加到分析请求之前

**存储格式：**
```javascript
{
  customPromptTemplates: {
    template1: { name: 'Business Email', content: 'Review this email...' },
    template2: { name: 'Casual Email', content: 'Check if...' },
    template3: { name: '', content: '' }
  }
}
```

**UI 流程：**
1. 用户打开弹出窗口 → 模板选择器出现
2. 用户从下拉列表中选择模板（显示模板名称）
3. 模板内容加载到可编辑的文本区域
4. 用户可以在分析前修改提示
5. 修改后的提示用于该特定审查
6. 设置中的原始模板保持不变

### 请求格式
```javascript
{
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-goog-api-key': apiKey
  },
  body: JSON.stringify({
    contents: [{
      parts: [{ text: prompt }]
    }]
  })
}
```

### 响应格式
```javascript
{
  candidates: [{
    content: {
      parts: [{ text: "Analysis result..." }]
    }
  }]
}
```

## 测试策略

### 手动测试检查清单
- [ ] 在 Thunderbird 中安装插件
- [ ] 在设置中配置 API 密钥
- [ ] 测试连接验证
- [ ] 撰写电子邮件并触发审查
- [ ] 验证分析正确显示
- [ ] 测试错误处理（无效 API 密钥）
- [ ] 使用各种电子邮件格式测试
- [ ] 使用长电子邮件测试（>10k 字符）
- [ ] 验证按钮工作（保持原样发送、编辑电子邮件、应用修改建议）

### 已处理的边缘情况
- 空主题/正文/收件人
- 非常长的电子邮件（在 10k 字符处截断）
- 不同格式的收件人（数组 vs 字符串）
- 无效 API 密钥
- 网络错误
- API 速率限制
- 格式错误的 API 响应

## 未来增强功能（超出范围）

1. **附件分析**：根据电子邮件内容检测缺失的附件
2. **多个 AI 模型**：支持其他 AI 提供商（OpenAI、Claude 等）
3. **批量审查**：一次审查多封草稿电子邮件
4. **历史记录**：跟踪审查历史和常见问题
5. **应用建议**：一键自动应用 AI 建议
6. **离线模式**：缓存常见检查以供离线使用
7. **语言支持**：多语言电子邮件分析
8. **更多模板槽位**：支持超过 3 个自定义提示模板

## 已知限制

1. **API 依赖**：需要活跃的互联网连接和有效的 API 密钥
2. **无附件分析**：无法检查实际附件存在
3. **速率限制**：限制因模型和账户级别而异；请参阅 Google 的[当前 Gemini API 速率限制](https://ai.google.dev/gemini-api/docs/rate-limits)
4. **仅纯文本**：分析纯文本正文，不包括 HTML 格式
5. **非实时**：按需进行分析，而非边输入边分析
6. **专注于英语**：AI 对英语电子邮件效果最好

## 开发环境

### 要求
- Thunderbird 102.0 或更高版本
- Node.js（用于语法检查）
- Python 3（用于图标生成，Pillow）
- 用于 API 测试的互联网连接

### 开发命令
```bash
# 验证 JavaScript 语法
for file in *.js; do node --check "$file"; done

# 运行所有自动化测试
npm test

# 验证 JSON
python3 -m json.tool manifest.json

# 打包扩展（需要 web-ext）
npm run package

# 在 Thunderbird 中运行（需要 web-ext）
npm run start
```

### 加载进行开发
1. 打开 Thunderbird
2. 转到工具 → 附加组件和主题
3. 点击齿轮图标 → 调试附加组件
4. 点击"加载临时附加组件"
5. 从此目录选择 manifest.json

## 维护说明

### 版本更新
- 同时更新 `manifest.json` 和 `package.json` 中的版本
- 如果功能有变化，更新 README
- 发布前运行安全扫描

### API 更改
如果 Google 更改 Gemini API：
- 更新 `popup.js` 和 `options.js` 中的端点
- 根据需要更新请求/响应格式
- 更新新错误代码的错误处理
- 发布前彻底测试

### 浏览器兼容性
- 清单中声明的最低安装版本：Thunderbird 102.0
- 推荐：Thunderbird 153 ESR 系列的最新维护更新版，或最新常规版本
- 继续使用 Manifest Version 2。静态源代码检查未发现专属 MV3 的依赖，但这并不能证明运行时兼容性。
- 本次检查未在 Thunderbird 102、153 ESR 或最新常规版本上进行实际运行测试。请参阅 [Thunderbird 支持的 WebExtension API](https://developer.thunderbird.net/add-ons/mailextensions/supported-webextension-api)。

## 贡献指南

1. 保持最小的代码更改
2. 遵循现有代码风格
3. 仅为复杂逻辑添加注释
4. 提交前运行语法验证
5. 运行 CodeQL 安全扫描
6. 如果行为改变，更新文档
7. 在 Thunderbird 中手动测试

## 许可证
MIT 许可证 - 请参阅 LICENSE 文件
