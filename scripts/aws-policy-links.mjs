import {readFile, writeFile} from 'node:fs/promises'

// 只修改 AWS 构建目录中的公开网址。旧站原文和收信邮箱在切流前保持不变。
for (const name of ['privacy-policy.md', 'terms-of-service.md']) {
    const file = new URL('../dist-aws/doc/' + name, import.meta.url)
    const text = await readFile(file, 'utf8')
    await writeFile(file, text.replaceAll('booking.zyyboh.com', 'book.zbohtech.com'))
}
