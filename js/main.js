'use strict';

/* ==========================================================================
   《红线事务所：临江县婚介所》启动入口 (main.js)
   ========================================================================== */

// The visible release badge follows the boot script's cache version, not a separate hard-coded counter.
const releaseId=document.currentScript?.src?new URL(document.currentScript.src).searchParams.get('v'):'';
window.addEventListener('DOMContentLoaded', () => {
  const versionBadge=document.getElementById('gameVersion');
  if(versionBadge&&/^\d+(?:\.\d+)*$/.test(releaseId||''))versionBadge.textContent='v'+releaseId;
  const boot = window.GameEngine.loadOrNew();

  const canvas = document.getElementById('pixelCanvas');
  const world = new window.PixelWorld(canvas, {
    onInteractEntity: (ent) => {
      window.GameUI.handleWorldEntityClick(ent);
    },
    onSelectMapScene: (sceneId) => {
      window.GameUI.travelAndEnterScene(sceneId);
    },
    onPetCat: () => {
      // 摸店猫红豆的小彩蛋
    }
  });

  world.setMode('scene', boot.state.currentScene || 'shop');
  window.GameUI.init(world);

  if (!boot.loaded) {
    window.GameUI.toast('欢迎来到临江县「红线事务所」！点击店里客人奉茶接待，或打开全景地图走街串巷吧。', 'gold');
  }
});
