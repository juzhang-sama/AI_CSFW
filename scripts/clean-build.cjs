/**
 * 清理构建目录脚本
 * 在打包前自动删除旧版本的构建文件，避免文件锁定问题
 */

const fs = require('fs');
const path = require('path');

// 读取 package.json 获取当前版本号
const packageJson = require('../package.json');
const version = packageJson.version;

// 构建目录路径
const distDir = path.join(__dirname, '..', 'dist-installer', version);

console.log(`🧹 清理构建目录: ${distDir}`);

// 检查目录是否存在
if (fs.existsSync(distDir)) {
    try {
        // 使用同步方法删除目录，设置重试参数
        fs.rmSync(distDir, {
            recursive: true,
            force: true,
            maxRetries: 5,
            retryDelay: 1000
        });
        console.log(`✅ 成功删除: ${distDir}`);
    } catch (error) {
        console.error(`❌ 删除失败: ${error.message}`);
        console.log('💡 提示: 请手动删除该目录或重启计算机后重试');
        process.exit(1);
    }
} else {
    console.log(`ℹ️  目录不存在，无需清理`);
}

console.log(`✨ 清理完成，准备打包 v${version}`);

