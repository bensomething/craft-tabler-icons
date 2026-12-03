<?php

namespace bensomething\tabler\helpers;

use bensomething\tabler\models\Icon;
use Craft;
use craft\helpers\FileHelper;

/**
 * Swaps Craft's own control panel icons for Tabler ones (Craft 5).
 *
 * Craft loads system icons from file aliases (`@appicons/<name>.svg`,
 * `@app/icons/light/<name>.svg`), and Yii resolves a per-file alias ahead of
 * its folder alias, so pointing each one at a Tabler SVG replaces the icon
 * everywhere it's used. Craft 6 resolves icon paths without aliases, so this
 * has no effect there.
 *
 * The SVGs are written to runtime storage rather than served from the plugin,
 * because they need the same CP hardening as the native icon sets: Craft's
 * hover/selection rules would otherwise fill Tabler's outline shapes.
 */
class CpIcons
{
    /**
     * Bump when the generated markup changes, so stale files get rewritten.
     */
    private const FORMAT = 1;

    /**
     * Thinner strokes for the large Settings page icons, closer to Font
     * Awesome's light style.
     */
    private const LIGHT_STROKE_WIDTH = '1.5';

    public static function register(): void
    {
        $map = require dirname(__DIR__) . '/cp-icons.php';

        foreach ($map['solid'] ?? [] as $craftIcon => $tablerIcon) {
            self::alias("@appicons/$craftIcon.svg", $tablerIcon);
        }

        foreach ($map['light'] ?? [] as $craftIcon => $tablerIcon) {
            self::alias("@app/icons/light/$craftIcon.svg", $tablerIcon, self::LIGHT_STROKE_WIDTH);
        }
    }

    private static function alias(string $alias, string $tablerIcon, ?string $strokeWidth = null): void
    {
        $icon = str_starts_with($tablerIcon, 'filled:')
            ? new Icon(substr($tablerIcon, 7), Icon::VARIANT_FILLED)
            : new Icon($tablerIcon);

        $path = self::svgPath($icon, $strokeWidth);

        if ($path !== null) {
            Craft::setAlias($alias, $path);
        }
    }

    /**
     * Writes the CP-ready SVG once, and again whenever the bundled icon is
     * newer (i.e. after a Tabler update).
     */
    private static function svgPath(Icon $icon, ?string $strokeWidth): ?string
    {
        $source = $icon->path();

        if ($source === null || !is_file($source)) {
            Craft::warning("Unknown Tabler icon for CP icon override: $icon->variant/$icon->name", __METHOD__);
            return null;
        }

        $dir = sprintf(
            '%s/tabler/cp-icons/v%d/%s%s',
            Craft::$app->getPath()->getRuntimePath(),
            self::FORMAT,
            $icon->variant,
            $strokeWidth !== null ? '-' . str_replace('.', '_', $strokeWidth) : '',
        );
        $target = "$dir/$icon->name.svg";

        if (!is_file($target) || filemtime($target) < filemtime($source)) {
            FileHelper::writeToFile($target, self::svg($icon, $strokeWidth));
        }

        return $target;
    }

    private static function svg(Icon $icon, ?string $strokeWidth): string
    {
        // Size comes from CP styles, as with Craft's own icons, which have no width/height
        $attributes = [
            'defaults' => false,
            'width' => false,
            'height' => false,
            'class' => false,
            'aria-hidden' => false,
        ];

        if ($strokeWidth !== null && $icon->variant === Icon::VARIANT_OUTLINE) {
            $attributes['stroke-width'] = $strokeWidth;
        }

        return Icon::hardenSvgShapes((string)$icon->svg($attributes));
    }
}
