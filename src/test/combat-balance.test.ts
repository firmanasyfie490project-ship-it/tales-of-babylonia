import { afterEach, describe, expect, it, vi } from "vitest";
import { createGame, damage, FX, startGame, spawnTargets, step, type Input } from "../game/engine";
import { COMBAT, elementalReaction,} from "../game/rules";
const idle = (): Input => ({mx:0,my:0,camYaw:0,attack:false,skill:false,burst:false,dash:false,switchTo:-1});
function prepare() {
  vi.spyOn(Math,"random").mockReturnValue(.5);
  const g=createGame();startGame(g);spawnTargets(g,1,6);g.bossKills=0;
  const e=g.enemies[0];if(!e)throw new Error("Boss missing");
  e.spawnT=0;e.shield=0;e.speed=0;g.p.iframe=999;
  return {g,e};
}
afterEach(()=>vi.restoreAllMocks());
describe("combined combat revision",()=>{
  it.each([[0,11],[1,8],[2,7],[3,16],[4,1]])("hero %i gets damage multiplier %i without changing Gilgamesh",(hero,mul)=>{
    const {g,e}=prepare();e.maxHp=e.hp=1e8;damage(g,e,100,{c:hero,source:hero});
    expect(g.nums.at(-1)?.v).toBe(135*mul);
  });
  it("Superconduct works in both orders and shreds defense 40% for eight seconds",()=>{
    expect(elementalReaction(0,3)).toBe("superconduct");expect(elementalReaction(3,0)).toBe("superconduct");
    const {g,e}=prepare();e.aura=0;e.auraT=5;
    damage(g,e,100,{c:3,source:3});expect(e.shredT).toBe(8);expect(g.nums.at(-1)?.v).toBe(3600);
    expect(COMBAT.shred).toBe(.4);expect(g.reactions.at(-1)?.text).toBe("SUPERCONDUCT");
  });
  it("Divine Shatter is a true critical 2.5x hit and destroys the barrier",()=>{
    const {g,e}=prepare();e.aura=1;e.auraT=5;e.shield=10000;
    damage(g,e,100,{c:2});expect(e.shield).toBe(0);expect(g.nums.at(-1)?.v).toBe(2363);expect(g.nums.at(-1)?.crit).toBe(true);
  });
  it("Sovereign resonance uses the attack owner, not the shared gold color",()=>{
    const {g,e}=prepare();e.aura=0;e.auraT=5;e.slowT=3;
    damage(g,e,100,{c:1,source:4});expect(g.reactions.at(-1)?.text).toBe("SOVEREIGN RESONANCE");
    expect(e.slowT).toBe(5);expect(g.nums.at(-1)?.v).toBe(162);
  });
  it("same-element hits refresh a five-second aura without reacting",()=>{
    const {g,e}=prepare();damage(g,e,1,{c:0});expect(e.auraT).toBe(5);
    damage(g,e,1,{c:0});expect(g.reactions).toHaveLength(0);
  });
  it("stagger interrupts attacks for 4.5 seconds and resets the bar",()=>{
    const {g,e}=prepare();e.stagger=1;g.tele.push({shape:0,x:0,z:0,yaw:0,r:3,ang:0,t:0,dur:1,dmg:10,owner:e.id});
    damage(g,e,500,{source:4,c:4});expect(e.staggerT).toBe(4.5);expect(g.tele).toHaveLength(0);
    for(let i=0;i<92;i++)step(g,idle(),.05);
    expect(e.staggerT).toBe(0);expect(e.stagger).toBe(e.maxStagger);expect(e.staggerRecovery).toBeGreaterThan(0);
  });
  it("Enuma Elish DoT deals 75 with red color, not Capitano damage or slow",()=>{
    const {g,e}=prepare();g.zones.push({x:e.x,z:e.z,r:15,t:4.5,tick:.01,interval:.4,dmg:75,c:4,source:4});
    step(g,idle(),.02);expect(g.nums.at(-1)?.c).toBe(4);expect(g.nums.at(-1)?.v).toBe(101);expect(e.slowT).toBe(0);
  });
  it("heavy critical hits pause simulation for 0.04 seconds",()=>{
    const {g,e}=prepare();vi.spyOn(Math,"random").mockReturnValue(0);
    damage(g,e,500,{source:4,c:4});expect(g.hitstop).toBe(.04);
    const t=g.time;step(g,idle(),.02);expect(g.time).toBe(t);step(g,idle(),.02);expect(g.hitstop).toBe(0);
  });
  it("the complete Ea cast produces its red ground zone",()=>{
    const {g,e}=prepare();g.active=4;e.hp=e.maxHp=1e8;g.gilEaKey=true;g.gilEaEnergy=100; // Raungan Ea sudah dilepas → Enuma Elish terbuka
    const input=idle();input.burst=true;
    for(let i=0;i<560;i++)step(g,input,1/60);
    expect(g.zones.some(z=>z.source===4&&z.c===4&&z.dmg===75)).toBe(true);
    expect(g.fx.some(f=>f.kind===FX.CRACKS)).toBe(true);
  });
});