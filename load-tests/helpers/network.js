// Módulo compartilhado para funções de rede
// Nota: IP spoofing é usado nos testes para evitar rate limit.
// O IP é rotacionado para que cada requisição caia num bucket próprio: sem a
// rotação a bateria reprovaria por `429` e mediria o rate limit, não a rota. A
// discussão de segurança da prática (inclusive o bloqueio de faixas privadas,
// ADR-0047) está em `docs/PROJECT_load-tests.md` — subseção `network.js` e o
// registro de `security/ip-spoofing-test.js`.

export function getRandomIP() {
  const octet = () => Math.floor(Math.random() * 255);
  return `${octet()}.${octet()}.${octet()}.${octet()}`;
}