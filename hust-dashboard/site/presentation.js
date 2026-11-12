(function(){
    'use strict';
    const slides=window.HUST_SLIDES;
    let index=Math.max(0,Math.min(slides.length-1,(Number(location.hash.slice(1))||1)-1));
    let notes=false;
    const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    function render(){
        const s=slides[index],chart=name=>`<figure class="chart-box"><img src="${esc(name)}" alt="Biểu đồ xuất trực tiếp từ dashboard: ${esc(s.title.replaceAll('\n',' '))}"></figure>`;
        const points=`<ul class="points">${s.points.map(p=>'<li>'+esc(p)+'</li>').join('')}</ul>`;
        let body=points;
        if(s.layout==='cover'||s.layout==='chart')body=chart(s.charts[0])+points;
        if(s.layout==='twocharts')body='<div class="chart-pair">'+s.charts.map(chart).join('')+'</div>'+points;
        if(s.layout==='metrics')body='<div class="metric-grid">'+s.metrics.map(([v,l,p])=>`<div class="metric-tile"><b>${esc(v)}</b><strong>${esc(l)}</strong><small>${esc(p)}</small></div>`).join('')+'</div>'+points;
        document.getElementById('slide-stage').innerHTML=`<p class="kicker">${esc(s.kicker)}</p><h1>${esc(s.title)}</h1><p class="subtitle">${esc(s.subtitle)}</p>${s.synthetic?'<div class="synthetic">MÔ PHỎNG · KHÔNG PHẢI DỮ LIỆU HUST</div>':''}<div class="slide-body ${esc(s.layout)}">${body}</div><div class="slide-sources"><span>${s.sources.map(src=>`<a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.title)} ↗</a>`).join(' · ')||'Nhóm đồ án · Phương pháp và đề xuất'}</span><b>${index+1} / ${slides.length}</b></div>`;
        document.getElementById('slide-position').textContent=`Slide ${index+1}/${slides.length} · Thành viên ${s.member} · ~${s.seconds} giây`;
        const panel=document.getElementById('speaker-notes');panel.hidden=!notes;panel.innerHTML=`<b>Thành viên ${s.member}</b><p>${esc(s.notes)}</p>`;
        document.getElementById('previous-slide').disabled=index===0;
        document.getElementById('next-slide').disabled=index===slides.length-1;
        document.getElementById('notes-toggle').setAttribute('aria-pressed',String(notes));
        window.HUST_PRESENTATION={index,slideCount:slides.length,render};
    }
    const move=delta=>{index=Math.max(0,Math.min(slides.length-1,index+delta));render();};
    document.getElementById('previous-slide').addEventListener('click',()=>move(-1));
    document.getElementById('next-slide').addEventListener('click',()=>move(1));
    document.getElementById('notes-toggle').addEventListener('click',()=>{notes=!notes;render();});
    document.getElementById('fullscreen').addEventListener('click',()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>{});});
    document.addEventListener('keydown',event=>{if(['ArrowRight','PageDown',' '].includes(event.key)){event.preventDefault();move(1);}if(['ArrowLeft','PageUp'].includes(event.key)){event.preventDefault();move(-1);}if(event.key==='Home'){index=0;render();}if(event.key==='End'){index=slides.length-1;render();}if(event.key.toLowerCase()==='n'){notes=!notes;render();}});
    render();
})();
