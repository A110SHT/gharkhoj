import re

with open('src/pages/Properties.tsx', 'r') as f:
    content = f.read()

# Fix price rendering fallback
# We need to replace the `if (rents.length === 0) {` block inside `if (isUnits) {`
search_block = """              if (isUnits) {
                if (rents.length === 0) {
                  return (
                    <>
                      <div className="text-xs text-muted-foreground">Unit Rent</div>
                      <span className="text-2xl font-bold text-primary">—</span>
                    </>
                  );
                }
                const min = Math.min(...rents);"""

replace_block = """              if (isUnits) {
                if (rents.length === 0) {
                  const fallback = typeof property.price === 'number' && property.price > 0 ? property.price : 0;
                  if (fallback > 0) {
                    return (
                      <>
                        <div className="text-xs text-muted-foreground">Monthly Rent</div>
                        <span className="text-2xl font-bold text-primary">
                          ₹{fmt(fallback)}
                        </span>
                      </>
                    );
                  }
                  return (
                    <>
                      <div className="text-xs text-muted-foreground">Unit Rent</div>
                      <span className="text-2xl font-bold text-primary">—</span>
                    </>
                  );
                }
                const min = Math.min(...rents);"""

content = content.replace(search_block, replace_block)

# Fix inferIsUnits
content = content.replace(
"""        const inferIsUnits = (p: Property) => {
          const scope = String(p.rentalScope || 'full_house').toLowerCase();
          const hasUnitsStructure = (p.floors || []).some(f => (f.units || []).length > 0);
          return scope.startsWith('uni') || hasUnitsStructure;
        };""",
"""        const inferIsUnits = (p: Property) => {
          const scope = String(p.rentalScope || 'full_house').toLowerCase();
          const hasUnitsStructure = (p.floors || []).some(f => (f.units || []).length > 0);
          return scope.startsWith('uni') || scope.includes('flat system') || hasUnitsStructure;
        };"""
)

# Fix normalizeSelectedScope regex
content = content.replace(
"const isUnits = /(unit|shared|room|studio|floor|commercial|office|shop)/i.test(r);",
"const isUnits = /(unit|shared|room|studio|floor|commercial|office|shop|flat system)/i.test(r);"
)

# Fix local isUnits
content = content.replace(
"""              const scope = String(property.rentalScope || 'full_house').toLowerCase();
              const hasUnitsStructure = (property.floors || []).some(f => (f.units || []).length > 0);
              const isUnits = scope.startsWith('uni') || hasUnitsStructure;""",
"""              const scope = String(property.rentalScope || 'full_house').toLowerCase();
              const hasUnitsStructure = (property.floors || []).some(f => (f.units || []).length > 0);
              const isUnits = scope.startsWith('uni') || scope.includes('flat system') || hasUnitsStructure;"""
)

with open('src/pages/Properties.tsx', 'w') as f:
    f.write(content)
