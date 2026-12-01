/**
 * Botón «Escuchar / Detener» del TTS.
 *
 * Cada botón lanza su audio con una clave y se fija en la del servicio: así
 * solo el que suena pasa a «Detener», y vuelve a «Escuchar» al parar, al
 * terminar o cuando otro audio lo sustituye.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

// Motor de voz falso: guarda los enunciados para poder terminarlos a mano.
const cola: any[] = [];
const g = globalThis as any;
g.window = g;
g.speechSynthesis = {
  paused: false,
  onvoiceschanged: null,
  getVoices: () => [{ name: 'Sabina', lang: 'es-MX' }],
  speak: (u: any) => { cola.push(u); u.onstart?.(); },
  cancel: () => { cola.length = 0; },
  resume: () => {},
};
g.SpeechSynthesisUtterance = class { text: string; onstart?: () => void; onend?: () => void; onerror?: (e: any) => void; onboundary?: () => void; constructor(text: string) { this.text = text; } };

const { ttsService } = await import('../src/lib/ttsService.js');
const esperarArranque = () => new Promise((resolve) => setTimeout(resolve, 200));

test('TTS: la clave del audio que suena', async (t) => {
  await t.test('1. Al lanzar un audio, su clave pasa a ser la que suena', () => {
    void ttsService.speak({ text: 'Hola', key: 'guia-1' });
    assert.equal(ttsService.getPlayingKey(), 'guia-1');
    ttsService.stop();
  });

  await t.test('2. Detener lo deja en silencio y avisa a los botones', () => {
    let avisos = 0;
    const off = ttsService.subscribe(() => { avisos++; });
    void ttsService.speak({ text: 'Hola', key: 'guia-1' });
    ttsService.stop();
    off();
    assert.equal(ttsService.getPlayingKey(), null);
    assert.equal(avisos, 2, 'Un aviso al empezar y otro al detener');
  });

  await t.test('3. Un audio nuevo sustituye al anterior', () => {
    void ttsService.speak({ text: 'Uno', key: 'guia-1' });
    void ttsService.speak({ text: 'Dos', key: 'probar' });
    assert.equal(ttsService.getPlayingKey(), 'probar', 'Solo el último botón queda en «Detener»');
    ttsService.stop();
  });

  await t.test('4. Al terminar el audio, el botón vuelve solo a «Escuchar»', async () => {
    let terminado = false;
    void ttsService.speak({ text: 'Hola.', key: 'guia-1', onEnd: () => { terminado = true; } });
    await esperarArranque();
    assert.equal(ttsService.getPlayingKey(), 'guia-1');
    cola.at(-1).onend();
    assert.equal(terminado, true);
    assert.equal(ttsService.getPlayingKey(), null);
  });

  await t.test('5. El final de un audio sustituido no apaga el que suena ahora', async () => {
    void ttsService.speak({ text: 'Uno.', key: 'guia-1' });
    await esperarArranque();
    const viejo = cola.at(-1);
    void ttsService.speak({ text: 'Dos.', key: 'guia-2' });
    viejo.onend();
    assert.equal(ttsService.getPlayingKey(), 'guia-2');
    ttsService.stop();
  });
});
