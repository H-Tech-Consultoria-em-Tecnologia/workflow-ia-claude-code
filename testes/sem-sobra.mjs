// Cada arquivo de teste trabalha numa pasta temporária só dele, apagada na saída, quando passa e quando falha.
// Quem morre sem avisar (Ctrl+C, falta de memória) deixa a pasta para a rodada seguinte apagar: dono morto e parada há mais de uma hora.
// Tem de ser a primeira importação. Quem pedir tmpdir() depois recebe essa pasta, inclusive os programas que o teste abre.
import { lstatSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const HORA = 3_600_000;
const apaga = (p) => { try { rmSync(p, { recursive: true, force: true, maxRetries: 3 }); } catch { /* o Windows não apaga arquivo aberto */ } };
const vivo = (pid) => { try { process.kill(pid, 0); return true; } catch (erro) { return erro.code !== 'ESRCH'; } };
for (const nome of readdirSync(tmpdir())) {
  const pid = nome.match(/^wia-testes-(\d+)-/)?.[1], p = join(tmpdir(), nome);
  if (pid) try { const s = lstatSync(p); if (s.isDirectory() && Date.now() - s.mtimeMs > HORA && !vivo(Number(pid))) apaga(p); } catch { /* outra rodada apagou antes */ }
}
const pasta = mkdtempSync(join(tmpdir(), `wia-testes-${process.pid}-`));
for (const nome of ['TMPDIR', 'TEMP', 'TMP']) process.env[nome] = pasta;
process.on('exit', () => apaga(pasta));
