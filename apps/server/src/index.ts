import { createApp } from './app.js';
import { loadServerConfig, webAppAvailable } from './config.js';

const config = loadServerConfig();
const { fastify, gameMasterPin, joinUrls } = await createApp({ config });

try {
  await fastify.listen({ host: config.host, port: config.port });
} catch (error) {
  await fastify.close();
  throw error;
}

const urls = joinUrls();
const line = '─'.repeat(58);
console.info(`\n${line}`);
console.info('  PNP ENGINE läuft');
console.info(line);
console.info(`  Spielleitung:   ${urls[0]}/#/gm`);
console.info(`  Spieler (WLAN): ${urls[0]}`);
console.info(`  Leinwand/TV:    ${urls[0]}/#/screen`);
if (urls.length > 1) {
  console.info(`  Weitere Adressen dieses PCs: ${urls.slice(1).join('  ·  ')}`);
  console.info('  (Falls das Handy nicht verbindet: eine andere Adresse probieren.)');
}
console.info(`  Spielleiter-PIN: ${gameMasterPin}`);
console.info(`  Daten:          ${config.dataDirectory}`);
if (!webAppAvailable(config)) {
  console.info('  ⚠ Web-App fehlt – bitte zuerst „pnpm run build“ ausführen.');
}
console.info(`${line}`);
console.info('  Handy kommt nicht rein? Test im Handy-Browser:');
console.info(`    ${urls[0]}/health  → muss {"status":"ok"} zeigen.`);
console.info('  Wenn nicht: gleiches WLAN? Gäste-WLAN? Windows-Firewall');
console.info('  (unter Windows: netzwerk-freigeben.bat ausführen).');
console.info(`${line}\n  Beenden mit Strg+C\n`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    void fastify.close().then(() => process.exit(0));
  });
}
