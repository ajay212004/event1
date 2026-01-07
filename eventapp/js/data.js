// Initial sample events. Stored in localStorage under 'events' key.
(function(){
  const key = 'ea_events_v1';
  const existing = localStorage.getItem(key);
  if (!existing) {
    const sample = [
      {id:1,title:'Community Coding Night',date:'2026-02-15',location:'Online',price:0,description:'A casual meetup for developers of all levels.',image:'https://picsum.photos/id/1005/600/400'},
      {id:2,title:'Design Thinking Workshop',date:'2026-02-28',location:'Downtown Studio',price:25,description:'Hands-on workshop exploring design methods.',image:'https://picsum.photos/id/1011/600/400'},
      {id:3,title:'Live Concert: The Openers',date:'2026-03-10',location:'City Hall',price:45,description:'Local indie band live performance.',image:'https://picsum.photos/id/1027/600/400'}
    ];
    localStorage.setItem(key,JSON.stringify(sample));
  }
})();

function loadEvents(){
  const key='ea_events_v1';
  try{return JSON.parse(localStorage.getItem(key))||[];}catch(e){return[]}
}
function saveEvents(events){
  localStorage.setItem('ea_events_v1',JSON.stringify(events));
}