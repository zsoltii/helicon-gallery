const INVALID_HTML_PATTERN = /<(html|body|link|script|head)[\s\/>]/i;
let currentGallery = null;
let galleryJson = null;
let defaultLanguage = null;
let currentLanguage = null;
let currentPosition = null;
let imagesLength = null;
const queryString = (function (a) { //IE compatible
    if (a == "") return {};
    const b = {};
    for (let i = 0; i < a.length; ++i) {
        const p = a[i].split('=', 2);
        if (p.length == 1)
            b[p[0]] = "";
        else
            b[p[0]] = decodeURIComponent(p[1].replace(/\+/g, " "));
    }
    return b;
})(window.location.search.substr(1).split('&'));
let castEnabled = false;
let infoHidden = false;
const cjs = new Castjs();

function castAvailable(logMessage) {
    $('.function i.fa-solid.fa-tower-broadcast').hide();
    $('.function i.fa-solid.fa-podcast').show();
    $('.function i.fa-brands.fa-chromecast').hide();
    castEnabled = false;
    if(logMessage) {
        console.info(logMessage);
    }
}

$(document).ready(function () {

    currentGallery = getUrlParameter("gallery");

    $.getJSON("gallery/" + currentGallery + "/data.json")
        .done(function (data) {
            initGallery(data);
        }).fail(function (jqxhr, textStatus, error) {
        alert("Gallery data load error: " + textStatus);
    });

    $('.goLeft a').click(function (e) {
        currentPosition--;
        loadImage();
        e.preventDefault();
    });

    $('.goRight a').click(function (e) {
        currentPosition++;
        loadImage();
        e.preventDefault();
    });

    $('.language button').click(function (e) {
        if ($('.language div.languageDropDown').hasClass('hidden')) {
            $('.language div.languageDropDown').removeClass('hidden');
        } else {
            $('.language div.languageDropDown').addClass('hidden');
        }
        e.preventDefault();
    });

    $('.language a').click(function (e) {
        $('.language div.languageDropDown').addClass('hidden');
        changeLanguage($(this).attr('data-language'));
        e.preventDefault();
    })

    $('.function i.fa-arrow-up').click(function (e) {
        toggleFullScreen();
        e.preventDefault();
    });

    $('.function i.fa-eye').click(function (e) {
        showInfo();
        e.preventDefault();
    });

    $('.function i.fa-eye-slash').click(function (e) {
        hideInfo();
        e.preventDefault();
    });

    $('.function i.fa-solid.fa-podcast').click(function (e) {
        if (cjs.available) {
            const castImageUrl = getCastImageUrl();
            cjs.cast(castImageUrl);
            castEnabled = true;
            $('.function i.fa-solid.fa-podcast').hide();
            $('.function i.fa-brands.fa-chromecast').show();
            console.info("Cast url: " + castImageUrl);
        } else {
            console.warn("ChromeCast is not available");
            castEnabled = false;
            $('.function i.fa-solid.fa-tower-broadcast').show();
            $('.function i.fa-solid.fa-podcast').hide();
            $('.function i.fa-brands.fa-chromecast').hide();
        }
        e.preventDefault();
    });

    $('.function i.fa-brands.fa-chromecast').click(function (e) {
        cjs.disconnect();
    });

    cjs.on('available', () => {
        castAvailable("ChromeCast is available");
    });

    cjs.on('disconnect', () => {
        castAvailable("ChromeCast disconnected");
    });

    cjs.on('event', (e) => {
        console.log(e);
    });

    $(window).on('hashchange', function () {
        if (galleryJson === null) {
            return;
        }
        const position = getPositionFromHash();
        if (position !== currentPosition) {
            currentPosition = position;
            loadImage();
        }
        replaceHash();
    });

    $(document).keydown(function (e) {
        if (e.which == 39 && currentPosition < (imagesLength - 1)) {
            $('.goRight a').click();
        } else if (e.which == 37 && currentPosition > 0) {
            $('.goLeft a').click();
        }
    });

    document.onfullscreenchange = function (event) {
        changeFullScreenIcon(event);
    };

    document.MSFullscreenChange = function (event) {
        changeFullScreenIcon(event);
    };

    document.onmozfullscreenchange = function (event) {
        changeFullScreenIcon(event);
    };

    document.onwebkitfullscreenchange = function (event) {
        changeFullScreenIcon(event);
    };
})

function getUrlParameter(parameter) {
    return '' + queryString[parameter];
}

function getGalleryPosition() {
    let hash = '' + location.hash;
    if (hash.length > 0) {
        hash = hash.substr(1);
    }
    return parseInt(hash);
}

function initGallery(data) {
    galleryJson = data;

    const urlLanguage = getUrlParameter("language").trim();
    if (urlLanguage.length > 0 && galleryJson.languages.indexOf(urlLanguage) > -1) {
        defaultLanguage = urlLanguage;
    } else {
        defaultLanguage = galleryJson.defaultLanguage;
    }

    imagesLength = galleryJson.images.length;
    currentPosition = getPositionFromHash();
    replaceHash();
    changeLanguage(defaultLanguage);
}

function getPositionFromHash() {
    const urlPosition = getGalleryPosition();
    if (isNaN(urlPosition)) {
        return 0;
    }
    return Math.min(Math.max(urlPosition, 1), imagesLength) - 1;
}

// normalizes the hash without adding a history entry
function replaceHash() {
    history.replaceState(null, '', '#' + (currentPosition + 1));
}

function changeLanguage(language) {
    currentLanguage = language;

    const logoUrl = null;

    if (galleryJson.logo.hasOwnProperty(language)) {
        $('.logo div').css("background-image", "url('" + galleryJson.logo[language] + "')");
    } else if (galleryJson.logo.hasOwnProperty(defaultLanguage)) {
        $('.logo div').css("background-image", "url('" + galleryJson.logo[defaultLanguage] + "')");
    } else {
        $('.logo div').css("background-image", "url('" + getFirstValue(galleryJson.logo) + "')");
    }

    // $('.logo div').removeClass();
    // $('.logo div').addClass(currentLanguage);

    loadImage();
    $('.language div.languageDropDown').addClass('hidden');
    $('.language button').html($(".language a[data-language='" + currentLanguage + "']").html());
    $('.language a').hide();
    galleryJson.languages.forEach(function (code) {
        $(".language a[data-language='" + code + "']").show();
    });
}

function loadImage() {
    location.hash = currentPosition + 1;

    showInfo();
    setTitle();
    setImageTitle();
    setImage();
}

function setTitle() {
    const hasTitle = galleryJson.title;
    let newTitle = null;
    if (hasTitle) {
        newTitle = galleryJson.title[currentLanguage];
        if ((newTitle == undefined) || newTitle == null) {
            newTitle = galleryJson.title[defaultLanguage];
        }
        if ((newTitle == undefined) || newTitle == null) {
            newTitle = getFirstValue(galleryJson.title);
        }
    }

    if ((newTitle == undefined) || newTitle == null) {
        $(".title").text('');
    } else {
        $(".title").text(newTitle);
        document.title = newTitle;
    }
}

function setImageTitle() {
    const hasImageTitle = !(galleryJson.images[currentPosition].title == undefined);
    let newImageTitle = null;

    if (hasImageTitle) {
        newImageTitle = galleryJson.images[currentPosition].title[currentLanguage];
        if ((newImageTitle == undefined) || newImageTitle == null) {
            newImageTitle = galleryJson.images[currentPosition].title[defaultLanguage];
        }
        if ((newImageTitle == undefined) || newImageTitle == null) {
            newImageTitle = getFirstValue(galleryJson.images[currentPosition].title);
        }
    }

    if ((newImageTitle == undefined) || newImageTitle == null) {
        $(".imageTitle").text('');
    } else {
        $(".imageTitle").text(newImageTitle);
    }
}

function setDescription() {
    setContent("description");
}

function setStory() {
    setContent("story");
}

function setContent(type) {
    const $element = $("." + type);
    const image = galleryJson.images[currentPosition];
    const available = image[type] || [];
    const language = [currentLanguage, defaultLanguage].find((code) => available.includes(code)) || available[0];

    if (language === undefined) {
        $element.removeData('content-url').text('').hide();
        return;
    }

    const url = "gallery/" + currentGallery + "/html/" + image.contentFolder + "/" + language + "/" + type + ".html";
    if ($element.data('content-url') === url) {
        // stays hidden while still loading
        $element.toggle($element.html() !== '');
        return;
    }
    $element.data('content-url', url).text('').hide();

    // on fast paging only the latest requested content may be shown
    const isOutdated = () => $element.data('content-url') !== url;

    $.ajax({url: url, dataType: 'html'})
        .done(function (content) {
            if (isOutdated()) {
                return;
            }
            if (INVALID_HTML_PATTERN.test(content)) {
                console.warn("Invalid html content in " + url);
                return;
            }
            $element.html(content);
            // the user may have hidden the information meanwhile
            if (!infoHidden) {
                $element.show();
            }
        })
        .fail(function (xhr, textStatus, error) {
            console.warn("Content load error. [status: " + xhr.status + "][error: " + error + "][url: " + url + "]");
            if (!isOutdated()) {
                $element.removeData('content-url');
            }
        });
}

function getImagePath() {
    return galleryJson.images[currentPosition].url;
}

function getImageUrl(imagePath) {
    return 'gallery/' + currentGallery + '/image/' + imagePath;
}

function getCastImageUrl() {
    return new URL(getImageUrl(getImagePath()), location.href).href;
}

function setImage() {
    const newImageUrl = getImagePath();
    if ((newImageUrl == undefined) || newImageUrl == null) {
        alert("image data error");
    } else {
        $("#heliconGalley").backstretch(getImageUrl(newImageUrl));
        if(castEnabled) {
            const castImageUrl = getCastImageUrl();
            cjs.cast(castImageUrl);
            console.info("Cast url: " + castImageUrl);
        }
    }
}

function processNavigationVisibility() {
    if (currentPosition == 0) {
        $('.goLeft').hide();
    } else {
        $('.goLeft').show();
    }

    if (currentPosition == (imagesLength - 1)) {
        $('.goRight').hide();
    } else {
        $('.goRight').show();
    }
}

function hideInfo() {
    infoHidden = true;
    $("#heliconGalley div").not('.function').not('.backstretch').not('.backstretch-item').hide();
    $('.function i.fa-eye').show();
    $('.function i.fa-eye-slash').hide();
}

function showInfo() {
    infoHidden = false;
    $('.logo, .logo div, .language, .title, .imageTitle').show();
    $('.languageDropDown').removeAttr('style');
    processNavigationVisibility();
    setStory();
    setDescription();
    $('.function i.fa-eye').hide();
    $('.function i.fa-eye-slash').show();
}

function toggleFullScreen() {
    if (document.fullscreenElement || document.MSFullscreenElement || document.mozFullScreenElement || document.webkitFullscreenElement) {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.msExitFullscreen) {
            document.msExitFullscreen();
        } else if (document.mozCancelFullScreen) {
            document.mozCancelFullScreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        }
    } else {
        var elem = document.getElementById("heliconGalley");
        if (elem.requestFullscreen) {
            elem.requestFullscreen();
        } else if (elem.msRequestFullscreen) {
            elem.msRequestFullscreen();
        } else if (elem.mozRequestFullScreen) {
            elem.mozRequestFullScreen();
        } else if (elem.webkitRequestFullscreen) {
            elem.webkitRequestFullscreen();
        }
    }
}

function changeFullScreenIcon(event) {
    if (document.fullscreenElement || document.msFullscreenElement || document.mozFullScreenElement || document.webkitFullscreenElement) {
        $('div i.fas.fa-arrow-up').addClass('fullscreen');
    } else {
        $('div i.fas.fa-arrow-up').removeClass('fullscreen');
    }
}

function getFirstValue(obj) {
    return obj[Object.keys(obj)[0]];
}
