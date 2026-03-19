with open('src/pages/PropertyDetail.tsx', 'r') as f:
    content = f.read()

content = content.replace(
"""                            const min = Math.min(...rents);
                            const max = Math.max(...rents);
                            const fmt = (v: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);
                            return min === max ? fmt(min) : `${fmt(min)} – ${fmt(max)}`;""",
"""                            const min = Math.min(...rents);
                            const max = Math.max(...rents);
                            return min === max ? fmt(min) : `${fmt(min)} – ${fmt(max)}`;"""
)

with open('src/pages/PropertyDetail.tsx', 'w') as f:
    f.write(content)
