/*
 * Full-size background image for an element.
 * Usage: $(container).backstretch(url)
 *
 * The image is swapped only after it has loaded, so the previous one stays visible meanwhile.
 * Positioning and scaling are done in CSS (.backstretch, .backstretch-item).
 */
(function ($) {
    $.fn.backstretch = function (url) {
        return this.each(function () {
            const $container = $(this);
            $container.data('backstretch-url', url);

            const image = new Image();
            image.className = 'backstretch-item';
            image.alt = '';
            image.onload = function () {
                // on fast paging only the latest requested image may be shown
                if ($container.data('backstretch-url') !== url) {
                    return;
                }
                let $wrap = $container.children('.backstretch');
                if ($wrap.length === 0) {
                    $wrap = $('<div class="backstretch"></div>').appendTo($container);
                }
                $wrap.empty().append(image);
            };
            image.onerror = function () {
                console.warn('Image load error: ' + url);
            };
            image.src = url;
        });
    };
})(jQuery);
