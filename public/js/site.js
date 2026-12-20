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
