'use strict';

/* ==========================================================================
   《红线事务所：临江县婚介所》启动入口 (main.js)
   ========================================================================== */

// The visible release badge follows the boot script's cache version, not a separate hard-coded counter.
const releaseId=document.currentScript?.src?new URL(document.currentScript.src).searchParams.get('v'):'';
window.addEventListener('DOMContentLoaded', () => {
  const versionBadge=document.getElementById('gameVersion');
  if(versionBadge&&/^\d+(?:\.\d+)*$/.test(releaseId||''))versionBadge.textContent='v'+releaseId;
  const recovery=window.M3SaveRecovery, engine=window.GameEngine;
  if(recovery&&!recovery.beforeBoot(engine))return;
  recovery?.attachWarnings(engine);
  const boot = engine.loadOrNew();
  if(boot.error){recovery?.show(boot.error);return;}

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
    window.N2.welcome(window.GameUI);
  }
});
