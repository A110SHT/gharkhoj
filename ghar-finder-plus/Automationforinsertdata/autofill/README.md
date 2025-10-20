# Ghar Autofill

This small script uses Playwright to automate filling the Add Property form in the local Ghar Khoj app.

Prerequisites

- Node.js 16+ installed
- The web app running at http://localhost:5173

Install

```powershell
cd Automationforinsertdata/autofill
npm install
npx playwright install
```

Run

```powershell
# For full house
node autofill.js full_house

# For units
node autofill.js units
```

Notes

- The script uses visible text and input IDs found in the React components. If your app changes, you may need to adapt selectors in `autofill.js`.
- The script runs the browser in non-headless mode so you can see the actions. Close the browser to end the script.
