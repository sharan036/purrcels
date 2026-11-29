// The native select keeps the device's own picker and keyboard interaction.
export function createPlayerPicker(form, call) {
  const field=form.querySelector('[data-player-field]');
  const select=form.elements.uid, search=field.querySelector('input[type=search]');
  const status=field.querySelector('[role=status]'), more=field.querySelector('[data-more-players]');
  let generation=0,timer,active=false,locked=false,loaded=false,nextOffset=0,hasMore=false;
  const placeholder=()=>new Option('Select a player…','');
  function announce(message) {status.textContent=message;}
  function controls() {
    select.required=active;
    select.disabled=!active || locked;
    search.disabled=!active || locked;
    more.disabled=!active || locked;
    field.hidden=!active;
  }
  async function load(append=false) {
    if (!active || locked) return;
    const ticket=++generation, offset=append?nextOffset:0;
    more.hidden=true;
    announce('Loading players…');
    try {
      const result=await call('players',{search:search.value.trim(),filter:'all',offset,forNotifications:true});
      if (generation!==ticket || !active) return;
      const pinned=select.value ? new Option(select.selectedOptions[0].text,select.value,true,true) : null;
      if (!append) select.replaceChildren(placeholder(),...(pinned?[pinned]:[]));
      const seen=new Set(Array.from(select.options,option=>option.value));
      for (const player of result.items) {
        const label=player.name?player.name+' · '+player.uid:player.uid;
        const existing=player.uid===pinned?.value?select.selectedOptions[0]:null;
        if (existing) {existing.text=label; if (player.banned) select.value='';}
        if (seen.has(player.uid) && !existing) continue;
        const option=existing || new Option(label,player.uid);
        option.disabled=Boolean(player.banned);
        if (!existing) select.add(option);
        seen.add(player.uid);
      }
      nextOffset=offset+result.items.length;
      loaded=true;hasMore=result.hasMore;more.hidden=!hasMore;
      more.textContent='Load more players';
      announce(!result.items.length && !append?'No matching players.':'');
    } catch {
      if (generation!==ticket || !active) return;
      loaded=false;hasMore=false;more.hidden=false;more.textContent='Retry player lookup';
      announce('Couldn’t load players.');
    }
  }
  search.addEventListener('input',()=>{
    clearTimeout(timer);generation++;loaded=false;nextOffset=0;hasMore=false;
    select.replaceChildren(placeholder());more.hidden=true;announce('Searching players…');
    timer=setTimeout(()=>load(),200);
  });
  search.addEventListener('keydown',event=>{
    if (event.key==='Enter') {event.preventDefault();clearTimeout(timer);load();}
  });
  more.addEventListener('click',()=>load(loaded && hasMore));
  return {
    update(single,freeze=false) {
      const wasActive=active;
      active=single;locked=freeze;controls();
      if (!single || freeze) {generation++;clearTimeout(timer);}
      if (single && !freeze) {
        more.hidden=loaded && !hasMore;
        if (!loaded || !wasActive) load();
      }
    },
    destroy() {generation++;active=false;clearTimeout(timer);}
  };
}
