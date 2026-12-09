// Pages opened before the checklist asset moved can still mount their active contest.
if (!window.JingtuPreparation) {
  const ready = import('./contest-preparation.js');
  window.JingtuPreparation = {
    mount(container, contest) {
      ready.then(() => {
        if (container.querySelector('[data-save]')?.dataset.save === contest.id) {
          window.JingtuPreparation.mount(container, contest);
        }
      });
    }
  };
}

