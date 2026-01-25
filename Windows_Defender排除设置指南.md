# Windows Defender 排除设置指南

## 📋 目的

将项目的打包输出目录添加到 Windows Defender 排除列表，防止实时保护锁定文件，导致打包失败。

---

## 🔧 操作步骤

### 方法 1: 通过 Windows 设置（推荐）

#### 步骤 1: 打开 Windows 安全中心

1. 按 `Win + I` 打开"设置"
2. 点击左侧的"隐私和安全性"
3. 点击"Windows 安全中心"
4. 点击"病毒和威胁防护"

#### 步骤 2: 进入排除设置

1. 向下滚动，找到"病毒和威胁防护设置"
2. 点击"管理设置"
3. 继续向下滚动，找到"排除项"
4. 点击"添加或删除排除项"

#### 步骤 3: 添加排除文件夹

1. 点击"+ 添加排除项"
2. 选择"文件夹"
3. 浏览并选择以下文件夹：
   ```
   C:\Users\wzj\Desktop\liandao\dist-installer
   ```
4. 点击"选择文件夹"确认

#### 步骤 4: （可选）添加其他相关文件夹

为了更彻底地解决问题，您还可以添加：

- **Python 打包输出目录**:
  ```
  C:\Users\wzj\Desktop\liandao\python\dist
  ```

- **Python 构建目录**:
  ```
  C:\Users\wzj\Desktop\liandao\python\build
  ```

- **Node modules（如果频繁重装依赖）**:
  ```
  C:\Users\wzj\Desktop\liandao\node_modules
  ```

---

### 方法 2: 通过 PowerShell（快速方法）

如果您熟悉命令行，可以使用 PowerShell 快速添加排除项：

#### 步骤 1: 以管理员身份打开 PowerShell

1. 按 `Win + X`
2. 选择"Windows PowerShell (管理员)"或"终端 (管理员)"

#### 步骤 2: 执行以下命令

```powershell
# 添加 dist-installer 目录到排除列表
Add-MpPreference -ExclusionPath "C:\Users\wzj\Desktop\liandao\dist-installer"

# 添加 Python 打包输出目录
Add-MpPreference -ExclusionPath "C:\Users\wzj\Desktop\liandao\python\dist"

# 添加 Python 构建目录
Add-MpPreference -ExclusionPath "C:\Users\wzj\Desktop\liandao\python\build"
```

#### 步骤 3: 验证排除项已添加

```powershell
# 查看所有排除路径
Get-MpPreference | Select-Object -ExpandProperty ExclusionPath
```

---

## ✅ 验证排除设置

### 方法 1: 通过 Windows 设置验证

1. 返回"病毒和威胁防护设置" → "排除项"
2. 确认您添加的文件夹出现在列表中

### 方法 2: 通过 PowerShell 验证

```powershell
Get-MpPreference | Select-Object -ExpandProperty ExclusionPath | Where-Object { $_ -like "*liandao*" }
```

应该显示您添加的所有路径。

---

## 🎯 完成后的操作

### 1. 删除锁定的文件

添加排除项后，删除被锁定的文件：

```powershell
Remove-Item -Path "C:\Users\wzj\Desktop\liandao\dist-installer\2.1.3" -Recurse -Force
```

### 2. 重新打包

```bash
cd C:\Users\wzj\Desktop\liandao
npx electron-builder
```

---

## ⚠️ 安全提示

### 排除项的影响

- ✅ **好处**: 防止 Windows Defender 锁定文件，提高打包速度
- ⚠️ **风险**: 排除的文件夹不会被实时保护扫描
- 💡 **建议**: 只排除构建输出目录，不要排除源代码目录

### 最佳实践

1. **仅排除必要的目录**: 只添加 `dist-installer`、`python/dist`、`python/build`
2. **定期扫描**: 完成开发后，可以手动扫描这些目录
3. **项目完成后移除**: 如果不再开发此项目，可以移除排除项

---

## 🔄 如何移除排除项

### 通过 Windows 设置

1. 进入"病毒和威胁防护设置" → "排除项"
2. 找到要移除的文件夹
3. 点击右侧的"..."按钮
4. 选择"删除"

### 通过 PowerShell

```powershell
# 移除特定排除项
Remove-MpPreference -ExclusionPath "C:\Users\wzj\Desktop\liandao\dist-installer"
```

---

## 📞 常见问题

### Q1: 添加排除项后仍然被锁定？

**解决方案**:
1. 重启 Windows Defender 服务
2. 或者重启计算机
3. 确认排除项路径完全正确（区分大小写）

### Q2: 没有管理员权限怎么办？

**解决方案**:
- 必须有管理员权限才能修改 Windows Defender 设置
- 联系系统管理员协助添加排除项
- 或者使用"方案 1: 重启计算机"来解决文件锁定问题

### Q3: 是否会影响系统安全？

**回答**:
- 影响很小，因为只排除了构建输出目录
- 源代码仍然受到保护
- 建议在项目完成后移除排除项

---

## 📝 总结

**推荐操作顺序**:

1. ✅ 添加 `dist-installer` 到 Windows Defender 排除列表
2. ✅ 删除 `dist-installer\2.1.3` 文件夹
3. ✅ 重新执行 `npx electron-builder`
4. ✅ 打包应该能顺利完成

**预期效果**:
- 不再出现"文件正由另一进程使用"错误
- 打包速度更快
- 可以连续多次打包而不会出现文件锁定问题

---

**创建日期**: 2025-01-25  
**适用版本**: Windows 10/11  
**项目**: DT-AI-Helper v2.1.3

