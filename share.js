
(function(){
  function build(slot){
    if(slot.dataset.built)return;
    slot.dataset.built='1';
    slot.classList.add('share');
    const label=document.createElement('span');
    label.className='share-label';label.textContent='共有';
    slot.appendChild(label);
    const msg=document.createElement('span');
    msg.className='share-msg';msg.setAttribute('role','status');
    function payload(){
      const url=location.href;
      let text=slot.dataset.text||document.title;
      if(!text.includes('#ばんえい競馬'))text+=' #ばんえい競馬';
      return {title:slot.dataset.title||document.title,text:text,url:url};
    }
    function btn(text,cls,fn){
      const b=document.createElement('button');
      b.type='button';b.className='share-btn'+(cls?' '+cls:'');
      b.textContent=text;b.addEventListener('click',fn);
      slot.appendChild(b);return b;
    }
    function open(u){window.open(u,'_blank','noopener,width=600,height=540')}
    if(navigator.share){
      btn('共有する','main',async()=>{
        const p=payload();
        try{await navigator.share(p)}catch(e){/* キャンセル時は無視 */}
      });
    }
    btn('X','',()=>{const p=payload();
      open('https://twitter.com/intent/tweet?text='
        +encodeURIComponent(p.text)+'&url='+encodeURIComponent(p.url))});
    btn('LINE','',()=>{const p=payload();
      open('https://social-plugins.line.me/lineit/share?url='
        +encodeURIComponent(p.url)+'&text='+encodeURIComponent(p.text))});
    btn('Facebook','',()=>{const p=payload();
      open('https://www.facebook.com/sharer/sharer.php?u='
        +encodeURIComponent(p.url))});
    btn('URLコピー','',async()=>{
      const url=payload().url;
      try{await navigator.clipboard.writeText(url)}
      catch(e){
        const ta=document.createElement('textarea');
        ta.value=url;document.body.appendChild(ta);ta.select();
        document.execCommand('copy');ta.remove();
      }
      msg.textContent='コピーしました';
      setTimeout(()=>{msg.textContent=''},2500);
    });
    slot.appendChild(msg);
  }
  document.querySelectorAll('.share-slot').forEach(build);
})();
