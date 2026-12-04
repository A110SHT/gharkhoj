with open('src/pages/Properties.tsx', 'r') as f:
    content = f.read()

content = content.replace(
"const isFull = /(full|entire|whole|house|apartment|flat|villa|bungalow)/i.test(r) || r === 'full_house';",
"const isFull = /(full|entire|whole|house|apartment|flat|villa|bungalow)/i.test(r) && !r.includes('flat system') || r === 'full_house';"
)

with open('src/pages/Properties.tsx', 'w') as f:
    f.write(content)

with open('src/pages/dashboard/SearchProperties.tsx', 'r') as f:
    content = f.read()

content = content.replace(
"const isFull = /(full|entire|whole|house|apartment|flat|villa|bungalow)/i.test(r) || r === 'full_house';",
"const isFull = /(full|entire|whole|house|apartment|flat|villa|bungalow)/i.test(r) && !r.includes('flat system') || r === 'full_house';"
)

with open('src/pages/dashboard/SearchProperties.tsx', 'w') as f:
    f.write(content)
