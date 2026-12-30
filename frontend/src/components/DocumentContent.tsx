type DocumentContentProps = {
  content: string
}

// Hiện nội dung tài liệu. Tài liệu chỉ dùng ba kiểu: tiêu đề "## ", gạch đầu dòng "- " và đoạn văn,
// nên tự đọc từng dòng là đủ, không phải cài thư viện Markdown.
export default function DocumentContent({ content }: DocumentContentProps) {
  // Các phần cách nhau bằng dòng trống.
  const blocks = content.split(/\r?\n\s*\r?\n/)

  return (
    <div className="max-w-prose space-y-3">
      {blocks.map((block, index) => {
        if (block.startsWith('## ')) {
          return (
            <h2 key={index} className="pt-3 text-lg font-semibold first:pt-0">
              {block.slice(3)}
            </h2>
          )
        }

        if (block.startsWith('- ')) {
          return (
            <ul key={index} className="list-disc space-y-1 pl-5">
              {block.split('\n').map((line, lineIndex) => (
                <li key={lineIndex}>{line.replace(/^- /, '')}</li>
              ))}
            </ul>
          )
        }

        return <p key={index}>{block}</p>
      })}
    </div>
  )
}
