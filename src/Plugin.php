<?php

namespace bensomething\tabler;

use bensomething\tabler\fields\TablerIconField;
use bensomething\tabler\helpers\CpIcons;
use bensomething\tabler\iconsets\TablerIconSet;
use bensomething\tabler\models\Icon;
use bensomething\tabler\web\twig\Extension;
use Craft;
use craft\events\RegisterComponentTypesEvent;
use craft\events\RegisterIconSetsEvent;
use craft\services\Fields;
use craft\services\Icons;
use yii\base\Event;

class Plugin extends \craft\base\Plugin
{
    public string $schemaVersion = '1.0.0';

    public function init(): void
    {
        parent::init();

        Event::on(
            Fields::class,
            Fields::EVENT_REGISTER_FIELD_TYPES,
            function(RegisterComponentTypesEvent $event) {
                $event->types[] = TablerIconField::class;
            }
        );

        $config = Craft::$app->getConfig()->getConfigFromFile('tabler');

        if (($config['cpIcons'] ?? false) && self::isCpWebRequest()) {
            CpIcons::register();
        }

        // Custom icon sets arrived in Craft 5.12
        $nativeIconSets = $config['nativeIconSets'] ?? true;

        if ($nativeIconSets && class_exists(Icons::class)) {
            Event::on(
                Icons::class,
                Icons::EVENT_REGISTER_ICON_SETS,
                function(RegisterIconSetsEvent $event) use ($nativeIconSets) {
                    if ($nativeIconSets === 'fields' && self::isAllSetsPickerRequest()) {
                        return;
                    }

                    $event->iconSets[] = new TablerIconSet([
                        'handle' => TablerIconSet::HANDLE_OUTLINE,
                        'name' => Craft::t('tabler', 'Tabler'),
                    ]);
                    $event->iconSets[] = new TablerIconSet([
                        'handle' => TablerIconSet::HANDLE_FILLED,
                        'name' => Craft::t('tabler', 'Tabler (Filled)'),
                        'variant' => Icon::VARIANT_FILLED,
                    ]);
                }
            );
        }

        Craft::$app->getView()->registerTwigExtension(new Extension());
    }

    private static function isCpWebRequest(): bool
    {
        $request = Craft::$app->getRequest();

        return !$request->getIsConsoleRequest() && $request->getIsCpRequest();
    }

    /**
     * Whether this request is loading an icon picker that offers every
     * registered set (entry type icons, option field option icons).
     * Native Icon fields ask for their selected sets by handle instead, so the
     * sets stay registered for them, for saved values, and for field settings.
     */
    private static function isAllSetsPickerRequest(): bool
    {
        $request = Craft::$app->getRequest();

        return !$request->getIsConsoleRequest()
            && $request->getActionSegments() === ['app', 'icon-picker-options']
            && $request->getBodyParam('sets') === '*';
    }
}
