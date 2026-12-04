with open('src/pages/dashboard/SearchProperties.tsx', 'r') as f:
    content = f.read()

content = content.replace(
"const isUnits = /(unit|shared|room|studio|floor|commercial|office|shop)/i.test(r);",
"const isUnits = /(unit|shared|room|studio|floor|commercial|office|shop|flat system)/i.test(r);"
)

with open('src/pages/dashboard/SearchProperties.tsx', 'w') as f:
    f.write(content)

with open('src/components/PropertyForm.tsx', 'r') as f:
    content = f.read()

content = content.replace(
"if (/(unit|room|shared|office|commercial|floor|space)/i.test(s)) return 'units';",
"if (/(unit|room|shared|office|commercial|floor|space|flat system)/i.test(s)) return 'units';"
)

with open('src/components/PropertyForm.tsx', 'w') as f:
    f.write(content)
