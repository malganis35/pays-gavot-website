// Comportements du thème d'origine (fond d'écran, menu déroulant, menu latéral repliable).
$(function () {
  // Fond d'écran qui suit la page
  $('body').css({ 'background-attachment': 'scroll', 'background-image': 'url(' + $('link[href*="/css/css.css"]').attr('href').replace(/css\/css\.css.*/, 'img/bg-body.jpg') + ')', height: 'auto' });
  function fitBackground() { $('body').css('background-size', $(window).width()); }
  fitBackground();
  $(window).on('resize', fitBackground);
  $(document).on('scroll', function () {
    $('body').css('background-position', '0px ' + window.pageYOffset + 'px');
  });

  // Menu déroulant des onglets
  if ($.fn.superfish) {
    $('div.nav-box ul#onglet').superfish({ delay: 600, speed: 'fast', autoArrows: true, dropShadows: false });
    $('span.sf-sub-indicator').empty();
  }

  // Galeries photo (Highslide d'origine remplacé par Fancybox)
  if ($.fn.fancybox) $('a.fancybox').fancybox({ padding: 4, loop: true });

  // Menu latéral : ouvre le groupe contenant la page courante, bascule au clic
  $('.selected_menu').parent().parent().parent().show();
  $('div.slidable').click(function () {
    if ($.trim($(this).next().html()) !== '') $(this).next().slideToggle();
  });
});

// Calendrier de la colonne de droite : navigation par mois côté client, à partir des événements fournis au build
$(function () {
  var $cal = $('#calendar');
  if (!$cal.length) return;
  var events = JSON.parse($cal.attr('data-events') || '[]');
  var months = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  var days = ['Lu', 'Ma', 'Me', 'Je', 'Ve', 'Sa', 'Di'];
  var now = new Date();
  var year = now.getFullYear(), month = now.getMonth();
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) { return $('<div>').text(s).html(); }
  function render() {
    var first = (new Date(year, month, 1).getDay() + 6) % 7; // lundi = 0
    var count = new Date(year, month + 1, 0).getDate();
    var html = '<table id="calendrier" class="table"><tr>' +
      '<td class="fleches"><a href="#" data-step="-1" aria-label="Mois précédent">&laquo;</a></td>' +
      '<td class="nom_mois" colspan="5">' + months[month] + ' ' + year + '</td>' +
      '<td class="fleches"><a href="#" data-step="1" aria-label="Mois suivant">&raquo;</a></td></tr><tr class="noms_jours">';
    for (var i = 0; i < 7; i++) html += '<td>' + days[i] + '</td>';
    html += '</tr><tr>';
    for (i = 0; i < first; i++) html += '<td class="cases_vides"></td>';
    for (var d = 1; d <= count; d++) {
      if ((first + d - 1) % 7 === 0 && d > 1) html += '</tr><tr>';
      var key = year + '-' + pad(month + 1) + '-' + pad(d);
      var todays = events.filter(function (e) { return e.start <= key && key <= e.end; });
      if (todays.length) {
        html += '<td class="evenement"><a href="' + esc(todays[0].href) + '" title="' + esc(todays.map(function (e) { return e.title; }).join(' / ')) + '">' + d + '</a></td>';
      } else {
        var isToday = year === now.getFullYear() && month === now.getMonth() && d === now.getDate();
        html += '<td class="' + (isToday ? 'aujourdhui' : 'jours') + '">' + d + '</td>';
      }
    }
    for (i = (first + count) % 7; i > 0 && i < 7; i++) html += '<td class="cases_vides"></td>';
    $cal.html(html + '</tr></table>');
  }
  $cal.on('click', 'a[data-step]', function (e) {
    e.preventDefault();
    month += parseInt($(this).attr('data-step'), 10);
    if (month < 0) { month = 11; year--; } else if (month > 11) { month = 0; year++; }
    render();
  });
  render();
});
