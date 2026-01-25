# 项目编程规范 (AI Coding Rules)

## 核心原则
写最少的代码解决问题。不要过度设计，不要"顺便"优化。
优先注重可扩展性，模块化，低耦合
---

## 硬性约束

### 代码量限制
- 单个函数 ≤ 40 行（不含空行/注释）
- 单个文件 ≤ 400 行
- 单次改动 ≤ 150 行；超过必须拆分多次提交
- 函数参数 ≤ 5 个；超过请用 struct/options 模式

### 复杂度限制
- 嵌套层级 ≤ 3 层（if/for/switch）
- 圈复杂度 ≤ 10
- 单行长度 ≤ 120 字符

---

## 禁止事项

### 绝对禁止
- ❌ 一个函数做多件事
- ❌ 复制粘贴代码（必须抽取公共函数）
- ❌ 魔法数字/字符串（必须定义常量）
- ❌ 空的 catch/recover 块
- ❌ 注释掉的代码（删掉，git 有历史）

### 不要做
- ❌ 不要"顺便"重构不相关的代码
- ❌ 不要添加"以后可能用到"的功能
- ❌ 不要写 TODO 注释然后不管
- ❌ 不要用缩写命名（除非是业界通用：ctx, err, req, resp）

---

## 编码前必做

### 改动超过 50 行时
1. 先用 2-3 句话描述方案
2. 列出要新增/修改的函数名
3. 确认后再写代码

### 新增功能时
1. 先写函数签名和注释
2. 确认接口设计后再实现
3. 同时写单元测试

---

## Go 语言规范

### 命名
- 包名：小写单词，不用下划线（`userservice` 而非 `user_service`）
- 接口：动词或 -er 后缀（`Reader`, `Handler`, `Validator`）
- 错误变量：`err` 开头（`errNotFound`, `errInvalidInput`）

### 错误处理
- 始终处理 error，不要用 `_` 忽略
- 用 `fmt.Errorf("context: %w", err)` 包装错误
- 在边界层（API handler）统一处理错误

### 并发
- 优先用 channel，少用 mutex
- goroutine 必须有退出机制
- 用 `sync.Once` 做单次初始化

### 结构
```
internal/
├── api/          # HTTP handlers
├── service/      # 业务逻辑
├── repository/   # 数据访问
├── config/       # 配置
└── util/         # 工具函数（尽量少放）
```

---

## 代码风格

### 函数顺序
1. 构造函数 (New...)
2. 公开方法 (大写开头)
3. 私有方法 (小写开头)
4. 辅助函数

### 注释要求
- 公开函数/类型必须有注释
- 注释说明 WHY，不是 WHAT
- 复杂逻辑写注释，简单代码不写

### 错误信息
- 小写开头，不加句号
- 包含上下文：`"parse config: %w"` 而非 `"error"`

---

## 测试规范

- 测试文件与源文件同目录：`foo.go` → `foo_test.go`
- 测试函数命名：`TestXxx_场景_预期结果`
- 表驱动测试优先
- 覆盖率目标：核心逻辑 ≥ 80%

---

## 提交规范

### Commit Message
```
<type>: <简短描述>

<可选的详细说明>
```

Type: feat, fix, refactor, docs, test, chore

### 示例
```
feat: add model mapping hot-reload support

- Add UpdateMappings() method to ModelMapper
- Watch config changes and trigger reload
```

---

## 代码审查检查清单

- [ ] 函数职责单一？
- [ ] 有没有重复代码？
- [ ] 错误都处理了？
- [ ] 有测试覆盖？
- [ ] 命名清晰易懂？