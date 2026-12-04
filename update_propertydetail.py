import re

with open('src/pages/PropertyDetail.tsx', 'r') as f:
    content = f.read()

# Fix price rendering fallback
search_block = """                        <div className="text-2xl font-bold text-primary">
                          {(() => {
                            const rents = (property.floors || []).flatMap(f => (f.units || []).map(u => u.rent || 0)).filter(r => r > 0);
                            if (rents.length === 0) return '—';
                            const min = Math.min(...rents);"""

replace_block = """                        <div className="text-2xl font-bold text-primary">
                          {(() => {
                            const rents = (property.floors || []).flatMap(f => (f.units || []).map(u => u.rent || 0)).filter(r => r > 0);
                            const fmt = (v: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);
                            if (rents.length === 0) {
                              const fallback = typeof property.price === 'number' && property.price > 0 ? property.price : 0;
                              return fallback > 0 ? fmt(fallback) : '—';
                            }
                            const min = Math.min(...rents);"""

content = content.replace(search_block, replace_block)

# Fix isUnits
content = content.replace(
"const isUnits = scope.startsWith('uni') || hasUnitsStructure;",
"const isUnits = scope.startsWith('uni') || scope.includes('flat system') || hasUnitsStructure;"
)

with open('src/pages/PropertyDetail.tsx', 'w') as f:
    f.write(content)
