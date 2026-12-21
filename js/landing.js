// If any Pulse app is used on this phone, show its headline and any insights (read from this phone only).
(function(){if(typeof FAM==='undefined'||!FAM.used())return;
  const strip=FAM.strip('none').replace('<h2>Across Pulse</h2>','<h2>Your day across Pulse</h2>').replace(/ target="_blank" rel="noopener"/g,'');
  document.getElementById('day').innerHTML=strip+FAM.insightsCard('none')})();
