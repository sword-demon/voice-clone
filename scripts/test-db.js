const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function testDatabase() {
  try {
    console.log('测试数据库连接...')
    
    // 测试连接
    await prisma.$connect()
    console.log('✅ 数据库连接成功')
    
    // 测试表结构
    console.log('检查数据表结构...')
    
    const tables = await prisma.$queryRaw`
      SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;
    `
    
    console.log('📊 数据表:')
    tables.forEach(table => {
      console.log(`  - ${table.name}`)
    })
    
    // 测试记录数
    console.log('统计记录数...')
    const [
      modelsCount,
      settingsCount,
      ttsRequestsCount,
      fileUploadsCount
    ] = await Promise.all([
      prisma.model.count(),
      prisma.settings.count(),
      prisma.tTSRequest.count(),
      prisma.fileUpload.count()
    ])
    
    console.log('📈 记录统计:')
    console.log(`  - Models: ${modelsCount}`)
    console.log(`  - Settings: ${settingsCount}`)
    console.log(`  - TTS Requests: ${ttsRequestsCount}`)
    console.log(`  - File Uploads: ${fileUploadsCount}`)
    
    console.log('✨ 数据库测试完成')
    
  } catch (error) {
    console.error('❌ 数据库测试失败:', error.message)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

testDatabase()