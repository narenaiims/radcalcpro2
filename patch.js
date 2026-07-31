const fs = require('fs');
let code = fs.readFileSync('src/main.tsx', 'utf8');
code = code.replace(/if \('serviceWorker' in navigator[\s\S]*?refreshing = true;\s*window\.location\.reload\(\);\s*\}\s*\}\);\s*\}/, `if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(function(registrations) {
    for(let registration of registrations) {
      registration.unregister();
    }
  });
}`);
fs.writeFileSync('src/main.tsx', code);
