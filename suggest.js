
(function(){
  "use strict";
  var SMALL={'ぁ':'あ','ぃ':'い','ぅ':'う','ぇ':'え','ぉ':'お','っ':'つ',
    'ゃ':'や','ゅ':'ゆ','ょ':'よ','ゎ':'わ','ァ':'ア','ィ':'イ','ゥ':'ウ',
    'ェ':'エ','ォ':'オ','ッ':'ツ','ャ':'ヤ','ュ':'ユ','ョ':'ヨ','ヮ':'ワ'};
  function normalize(v){
    return String(v==null?'':v).normalize('NFKC')
      .replace(/[\u3000\s・\-‐‑–—_]/g,'')
      .replace(/[！-～]/g,function(c){
        return String.fromCharCode(c.charCodeAt(0)-0xFEE0);})
      .replace(/[ぁ-ん]/g,function(c){
        return String.fromCharCode(c.charCodeAt(0)+0x60);})
      .replace(/[ぁ-んァ-ヶ]/g,function(c){return SMALL[c]||c;})
      .replace(/ー/g,'')
      .toLowerCase();
  }
  function escHtml(v){
    return String(v).replace(/[&<>"']/g,function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});
  }
  // items: [{n:名前, k:種別, m:補足, u:URL(任意), w:勝数}]
  function attach(input,opts){
    opts=opts||{};
    var items=(opts.items||[]).map(function(d){
      return {n:d.n,k:d.k,m:d.m,u:d.u,w:d.w||0,norm:normalize(d.n)};
    });
    var wrap=document.createElement('div');
    wrap.className='ac-wrap';
    input.parentNode.insertBefore(wrap,input);
    wrap.appendChild(input);
    var clear=document.createElement('button');
    clear.type='button';clear.className='ac-clear';clear.textContent='\u00d7';
    clear.setAttribute('aria-label','入力を消す');clear.hidden=true;
    wrap.appendChild(clear);
    var list=document.createElement('div');
    list.className='ac-list';list.hidden=true;
    list.id=(input.id||'ac')+'-list';
    list.setAttribute('role','listbox');
    (opts.listParent||wrap).appendChild(list);
    input.setAttribute('role','combobox');
    input.setAttribute('aria-expanded','false');
    input.setAttribute('aria-controls',list.id);
    input.setAttribute('aria-autocomplete','list');
    var shown=[],active=-1,composing=false;
    function paintClear(){clear.hidden=!input.value;}
    function close(){
      list.hidden=true;shown=[];active=-1;
      input.setAttribute('aria-expanded','false');
      input.removeAttribute('aria-activedescendant');
    }
    function paint(){
      var els=list.querySelectorAll('.ac-item');
      els.forEach(function(el,i){
        el.classList.toggle('active',i===active);
        el.setAttribute('aria-selected',i===active?'true':'false');
        if(i===active&&el.scrollIntoView)el.scrollIntoView({block:'nearest'});
      });
      if(active>=0)input.setAttribute('aria-activedescendant',list.id+'-'+active);
      else input.removeAttribute('aria-activedescendant');
    }
    function nameHtml(d,q){
      if(!q)return escHtml(d.n);
      // 正規化は原則1文字対1文字（空白・長音の除去を除く）なので、
      // 元の名前を1文字ずつ正規化して対応位置を探す
      var map=[],norm='';
      for(var i=0;i<d.n.length;i++){
        var c=normalize(d.n[i]);
        for(var j=0;j<c.length;j++){map.push(i);norm+=c[j];}
      }
      var at=norm.indexOf(q);
      if(at<0)return escHtml(d.n);
      var a=map[at],b=map[at+q.length-1]+1;
      return escHtml(d.n.slice(0,a))+'<mark>'+escHtml(d.n.slice(a,b))
        +'</mark>'+escHtml(d.n.slice(b));
    }
    function render(listItems,q,head){
      shown=listItems;active=listItems.length?0:-1;
      var h=head?'<div class="ac-head">'+escHtml(head)+'</div>':'';
      if(!listItems.length){
        h+='<div class="ac-empty">該当する名前が見つかりません。'
          +'ひらがな・一部だけでも検索できます。</div>';
      }
      list.innerHTML=h;
      listItems.forEach(function(d,i){
        var b=document.createElement('button');
        b.type='button';b.className='ac-item';b.id=list.id+'-'+i;
        b.setAttribute('role','option');
        b.innerHTML=(d.k?'<span class="tag'+(d.k==='騎手'?' jockey':'')
            +'">'+escHtml(d.k)+'</span>':'')
          +'<span class="s-name">'+nameHtml(d,q)+'</span>'
          +(d.m?'<span class="s-meta">'+escHtml(d.m)+'</span>':'');
        b.addEventListener('pointerdown',function(e){
          e.preventDefault();choose(i);
        });
        b.addEventListener('mouseenter',function(){active=i;paint();});
        list.appendChild(b);
      });
      list.hidden=false;
      // 横1行に収まらない補足は出さない（馬名を潰さない）
      list.querySelectorAll('.ac-item').forEach(function(el){
        var meta=el.querySelector('.s-meta');
        if(meta&&el.scrollWidth>el.clientWidth+1)meta.style.display='none';
        if(el.scrollWidth>el.clientWidth+1)el.classList.add('compact');
      });
      // 入力欄より広くした分が画面右にはみ出したら左へ寄せる
      list.style.transform='';
      var r=list.getBoundingClientRect();
      var dx=r.right-(window.innerWidth-8);
      if(dx>0){
        dx=Math.min(dx,Math.max(0,r.left-8));
        if(dx>0)list.style.transform='translateX(-'+dx+'px)';
      }
      input.setAttribute('aria-expanded','true');
      paint();
    }
    function search(){
      var q=normalize(input.value);
      if(!q){
        if(opts.showPopular){
          var pop=items.slice().sort(function(a,b){return b.w-a.w;})
            .slice(0,opts.limit||10);
          render(pop,'','勝利数上位');
        }else close();
        return;
      }
      var hit=[];
      items.forEach(function(d){
        var at=d.norm.indexOf(q);
        if(at>=0)hit.push({d:d,score:(d.norm===q?0:at===0?1:2)});
      });
      hit.sort(function(a,b){
        return a.score-b.score||b.d.w-a.d.w||a.d.n.length-b.d.n.length;
      });
      render(hit.slice(0,opts.limit||10).map(function(x){return x.d;}),q,'');
    }
    function choose(i){
      var d=shown[i];
      if(!d)return;
      input.value=d.n;paintClear();close();
      if(opts.onSelect)opts.onSelect(d);
      else if(d.u)location.href=d.u;
    }
    input.addEventListener('input',function(){
      paintClear();
      if(!composing)search();
    });
    input.addEventListener('compositionstart',function(){composing=true;});
    input.addEventListener('compositionend',function(){
      composing=false;paintClear();search();
    });
    input.addEventListener('focus',function(){
      paintClear();
      if(input.value||opts.showPopular)search();
    });
    input.addEventListener('keydown',function(e){
      if(e.isComposing||composing)return;
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault();
        if(list.hidden){search();return;}
        if(!shown.length)return;
        var d=e.key==='ArrowDown'?1:-1;
        active=(active+d+shown.length)%shown.length;
        paint();
      }else if(e.key==='Enter'){
        if(!list.hidden&&active>=0){e.preventDefault();choose(active);}
      }else if(e.key==='Escape'){
        if(!list.hidden){e.preventDefault();close();}
      }else if(e.key==='Tab'){
        close();
      }
    });
    clear.addEventListener('pointerdown',function(e){e.preventDefault();});
    clear.addEventListener('click',function(){
      input.value='';paintClear();
      if(opts.onClear)opts.onClear();
      input.focus();search();
    });
    document.addEventListener('pointerdown',function(e){
      if(!wrap.contains(e.target)&&!list.contains(e.target))close();
    });
    paintClear();
    return {close:close,refresh:paintClear};
  }
  window.BaneiSuggest={attach:attach,normalize:normalize};
})();
