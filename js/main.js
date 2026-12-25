'use strict';

/* ==========================================================================
   《红线事务所：临江县婚介所》启动入口 (main.js)
   ========================================================================== */

// The visible release badge follows the boot script's cache version, not a separate hard-coded counter.
const releaseId=document.currentScript?.src?new URL(document.currentScript.src).searchParams.get('v'):'';
window.addEventListener('DOMContentLoaded', async () => {
  const versionBadge=document.getElementById('gameVersion');
  if(versionBadge){
    if(/^\d+(?:\.\d+)*$/.test(releaseId||''))versionBadge.textContent='v'+releaseId;
    else if(/^[ra]\d+(?:\.\d+)*$/i.test(releaseId||''))versionBadge.textContent=releaseId.toUpperCase()+' 预览';
  }
  const recovery=window.M3SaveRecovery, engine=window.GameEngine;
  if(recovery&&!recovery.beforeBoot(engine))return;
  if (window.R4PracticeStore?.enabled()) {
    await R4PracticeStore.prepare();
    try { R4PracticeStore.read(M3Storage.read('red_thread_agency_a5_practice_v1')); }
    catch (err) {
      if (await window.GameUI?.confirmDialog?.({title:'沙盒恢复确认',message:err.message+'\n停用分区，明确改用本机沙盒副本？取消可前往恢复页导出。',tone:'warn'})) {
        localStorage.removeItem('a5.practice.partitions');
      } else { recovery?.show('storage'); return; }
    }
  }
  recovery?.attachWarnings(engine);
  const boot = engine.loadOrNew();
  if(boot.error){recovery?.show(boot.error);return;}
  window.N2Growth?.migrateLegacySubjects?.(engine);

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
