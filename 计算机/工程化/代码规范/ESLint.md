---
originalPath: Web/工程化/ESLint.md
primaryCategory: 计算机/工程化/代码规范
categories:
  - path: 计算机/工程化/代码规范
    reason: 核心学习对象为“ESLint”，正文依据：“npx eslint --init”；据其实体与学习对象归入计算机/工程化/代码规范。
classificationStatus: confirmed
relations: []
tags: []
---
### 配置 `ESlint`

```shell
npx eslint --init
```

```shell
? How would you like to use ESLint? ...
  To check syntax only
> To check syntax and find problems
√ How would you like to use ESLint? · problems
√ What type of modules does your project use? · esm
√ Which framework does your project use? · react
√ Does your project use TypeScript? · No / Yes
√ Where does your code run? · browser
√ What format do you want your config file to be in? · JSON
Local ESLint installation not found.
The config that you've selected requires the following dependencies:

eslint-plugin-react@latest @typescript-eslint/eslint-plugin@latest @typescript-eslint/parser@latest eslint@latest
√ Would you like to install them now? · No / Yes
√ Which package manager do you want to use? · npm
```

## 检查看到的配置是否真的生效

旧对话曾生成 JSON 形式的传统配置。使用新版本时，应按当前项目确定是否使用 eslint.config.js、eslint.config.mjs 等扁平配置文件，迁移要同时对照插件和忽略项。可针对一份包含已知违规的测试文件查看 `--print-config` 与 lint 返回码，确认选用的解析器和规则。[ESLint 迁移指南](https://eslint.org/docs/latest/use/configure/migration-guide)
