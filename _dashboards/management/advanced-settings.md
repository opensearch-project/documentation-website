---
layout: default
title: Advanced settings
parent: Dashboards management
nav_order: 10
---

# Advanced settings in OpenSearch Dashboards

Use the **Advanced settings** page to modify settings that govern OpenSearch Dashboards behavior. These settings can be used to customize the look and feel of the application, change the behavior of certain features, and more. A view of the interface is shown in the following image.

![Advanced settings interface in OpenSearch 2.14]({{site.url}}{{site.baseurl}}/images/dashboards/advanced-settings.png){: width="700" }

To access **Advanced settings**, go to **Dashboards Management** and select **Advanced settings**. The page is divided into the following sections: [Admin](#admin-settings), [General](#general-settings), [Appearance](#appearance-settings), [Banner](#banner-settings), [Discover](#discover-settings), [Explore](#explore-settings), [Notifications](#notifications-settings), [Search](#search-settings), [Timeline](#timeline-settings), [VisBuilder](#visbuilder-settings), and [Visualization](#visualization-settings). Some sections appear only when the corresponding feature is enabled. Each section contains a set of its respective settings. You can modify these settings by editing their fields. Once you've made the changes, select **Save** to apply them.

{::nomarkdown}<img src="{{site.url}}{{site.baseurl}}/images/icons/alert-icon.png" class="inline-icon" alt="alert icon"/>{:/} **Note**<br>Certain settings require you to modify the `opensearch_dashboards.yml` file and restart OpenSearch Dashboards. For more information, see [Configuring OpenSearch Dashboards]({{site.url}}{{site.baseurl}}/install-and-configure/configuring-dashboards/).
{: .note}

## Required permissions

To modify settings, you must have permission to make changes. See [Multi-tenancy configuration]({{site.url}}{{site.baseurl}}/security/multi-tenancy/multi-tenancy-config/#give-roles-access-to-tenants) for guidance about assigning role access to tenants.

## Advanced settings descriptions

The following tables describe the core advanced settings.

### Admin settings

The **Admin** section appears only when saved object permission control is enabled (`savedObjects.permission.enabled: true` in `opensearch_dashboards.yml`). The following table describes the **Admin** settings.

Setting | Description
:--- | :---
`enableGlobalSettingControl`  | When enabled, only dashboard admins can edit global settings. All other users see global settings as read-only. Requires a page reload. Default is `Off`.  |

### General settings

The following table describes the **General** settings.

Setting | Description
:--- | :---
`csv:quoteValues`  | Defines whether to enclose values containing special characters or multiline values within double quotation marks `"`. Default is `On`.  |
`csv:separator`  | Defines whether to use a specific character or string to delimit exported values. Default is `,`.  |
`data:withLongNumerals`  | Enables precise handling of extremely large numbers. Disable this setting to optimize performance when high precision for large values isn't required. Default is `On`.  |
`dateFormat`  | Defines the format for displaying dates. Default is `MMM D, YYYY @ HH:mm:ss.SSS`.  |
`dateFormat:dow`  | Defines the day on which to start the week. Default is `Sunday`.  |
`dateFormat:scaled`  | Defines the format for timestamps. The timestamp format changes depending on the amount of time between measurements (hour, minutes, seconds, and milliseconds). The keys are time periods in [ISO8601](https://www.iso.org/iso-8601-date-and-time-format.html) format: `YYYY-MM-DD`.   |
`dateFormat:tz`  | Defines the time zone for OpenSearch Dashboards. Default is the time zone detected by your browser.  |
`dateNanosFormat`  | Defines the format for representing dates with nanoseconds. Default is `MMM D, YYYY @ HH:mm:ss.SSSSSSSSS`.  |
`defaultDataSource`  | Defines the data source to access if no data source is set. This setting is available only when multiple data sources are enabled (`data_source.enabled: true` in `opensearch_dashboards.yml`). Default is `null`.  |
`defaultIndex`  | Defines the default index for all indexes in an OpenSearch cluster. If no indexes are added, `defaultIndex` is set to `null`. However, if one or more indexes are added, `defaultIndex` is assigned the value of the first index in the list. Default is `null`.  |
`defaultRoute`  | Defines the gateway point. Use this setting to change the landing page for OpenSearch Dashboards. The setting must be a relative URL. Default is `/app/home`. |
`enableAIFeatures`  | Enables or disables all AI-powered features in OpenSearch Dashboards, such as generating queries from natural language in the query editor. When saved object permission control is enabled, only dashboard admins can modify this setting. Requires a page reload. Default is `On`.  |
`fields:popularLimit` | Defines the number of N fields to be displayed. Default is `10`.  |
`filterEditor:suggestValues` | Defines whether the filter editor suggests field values. Default is `On`.  |
`filters:pinnedByDefault`  | Defines whether filters are automatically pinned. To keep a filter visible across all applications, you can select the filter and then the **Pin across all apps** option. Default is `Off.`  |
`format:bytes:defaultPattern`  | Defines the default numeral format for the bytes format. Default is `0,0.[0]b`.  |
`format:currency:defaultPattern` | Defines the default numeral format for the currency format. Default is `($0,0.[00])`.  |
`format:defaultTypeMap` | Defines the default format name for each field type using a mapping. If the field type isn't specified, then `_default_` is used.  |
`format:number:defaultLocale`  | Defines the language locale for numerals. Default is `en`. To change the language of the OpenSearch Dashboards interface, set `i18n.locale` in `opensearch_dashboards.yml`. For more information, see [Language settings]({{site.url}}{{site.baseurl}}/install-and-configure/configuring-dashboards/#language-settings).  |
`format:number:defaultPattern`  | Defines the default numeral format for the number format. Default is `0,0.[000]`.  |
`format:percent:defaultPattern`  | Defines the default numeral format for the percent format. Default is `0,0.[000]%`.  |
`histogram:barTarget`  |  Defines a specified number of bars for date histograms that use the `auto` interval. Default is `50`.  |
`histogram:maxBars`  | Defines the maximum number of bars to show in date histograms. Default is `100`.  |
`history:limit` | Defines how many of the most recent values to store in the history. Default is `10`.  |
`home:useNewHomePage`  | Enables or disables the new home page. This setting also changes the rest of OpenSearch Dashboards: the header is more compact, and the left navigation is organized into groups. Requires a page reload. When Explore is enabled, this setting is always `On` and cannot be changed. Default is `Off`.  |
`indexPattern:placeholder`  | Defines the placeholder value to use when creating index patterns.  |
`metaFields` | Enables fields that are not part of the `_source` field to be merged into the document. Default is `_source`, `_id`, `_type`, `_index`, and `_score`.  |
`metrics:max_buckets` | Defines the maximum number of buckets that a single data source can return. Default is `2000`.  |
`query:allowLeadingWildcards`  | Defines whether `*` is allowed as the first character in a query clause. Default is `On`.  | 
`query:queryString:options`  |  Defines the options for the Lucene query string parser. Default is `{ "analyze_wildcard": true }`.  |
`reporting:useFOR`  | Enables or disables `ForeignObject` rendering for embedding of external content into reports. The `reporting:useFOR` and `reporting:useOcr` options are visible only after installing the reporting plugin. Default is `On`.  |
`reporting:useOcr`  | Enables or disables optical character recognition (OCR) on PDF reports. The `reporting:useFOR` and `reporting:useOcr` options are visible only after installing the reporting plugin. Default is `Off`.  |
`savedObjects:listingLimit`  | Defines the number of objects to fetch when viewing a listing page. Default is `1000`.  |
`savedObjects:perPage`  | Defines the number of objects to display on each page of the load dialog. Default is `20`.  |
`search:queryLanguage`  | Defines the query language for OpenSearch Dashboards. Default is `DQL`.  |
`shortDots:enable`  | Enables or disables the shortening of long fields. Default is `Off`.  |
`sort:options`  | Defines the options for the sort parameter. Default is `boolean`.  |
`state:storeInSessionStorage`  | Enables or disables URL session storage. Default is `Off`.  |
`timepicker:quickRanges`  | Defines the quick-select time ranges to display in the time filter.  |
`timepicker:refreshIntervalDefaults` | Defines the time filter's default refresh interval, in milliseconds. Default is `0`.  |
`timepicker:timeDefaults`  | Defines the default time period for data analysis. Default is `Last 15 minutes`.  |
`truncate:maxHeight`  | Defines the maximum height of a table cell. Default is `115` pixels.

### Appearance settings

The following table describes the **Appearance** settings.

Setting | Description
:--- | :---
`accessibility:disableAnimations`  | Enables or disables animations. Default is `Off`.  |
`pageNavigation`  | Defines the navigation pane style. Default is `Modern`.  |
`theme:darkMode` | Enables or disables dark mode. Default is `Off`. Dark mode is available only in OpenSearch Dashboards versions 2.10 and later. |
`theme:enableUserControl`  | Enables users to control the theme and dark mode using the **Appearance** menu in the top navigation. When enabled, administrators can no longer set `theme:darkMode` and `theme:version` globally. Requires a page reload. Default is `Off`.  |
`theme:version`  | Defines the theme to use for the current and subsequent versions of OpenSearch Dashboards. Valid values are `v7`, `Next (preview)`, and `v9 (preview)`. Requires a page reload. When Explore is enabled, this setting is always `v9 (preview)` and cannot be changed. Default is `Next (preview)`.  |

### Banner settings

The **Banner** section appears only when the global banner is enabled (`banner.enabled: true` in `opensearch_dashboards.yml`). The default values of these settings are taken from the `banner` settings in `opensearch_dashboards.yml`. For example, `banner.isVisible` defines the default value of `banner:active`. All banner settings require a page reload. The following table describes the **Banner** settings.

Setting | Description
:--- | :---
`banner:active`  | Defines whether the global banner is visible. Default is `On`.  |
`banner:color`  | Defines the color scheme for the global banner. Valid values are `primary`, `warning`, and `danger`. Default is `primary`.  |
`banner:content`  | Defines the content of the global banner displayed at the top of the page. Supports [Markdown](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax). Default is `Banner Content`.  |
`banner:iconType`  | Defines the icon to display in the global banner. Valid values are `iInCircle`, `help`, `alert`, `warning`, `check`, and `bell`. Default is `iInCircle`.  |
`banner:useMarkdown`  | Defines whether Markdown in the banner content is rendered. Default is `On`.  |

### Discover settings

The following table describes the **Discover** settings.

Setting | Description
:--- | :---
`context:defaultSize`  | Defines the number of surrounding entries to show in the context view. Default is `5`.  |
`context:step`  | Defines the number by which to increment or decrement the context size. Default is `5`.  |
`context:tieBreakerFields`  | Defines the fields that are used to break a tie between documents that have the same timestamp value. The first field that is present and sortable in the current index pattern is used. Default is `_doc`.  |
`defaultColumns`  | Defines the columns that appear by default on the **Discover** page. Default is `_source`.  |
`discover:aggregationSampleSize`  | Defines the number of rows to show for an aggregating query, such as a query containing the `stats` command. Default is `2000`.  |
`discover:aggs:terms:size`  | Defines the number of terms that are visualized when selecting the **Visualize** button in the field dropdown. Default is `20`.  |
`discover:modifyColumnsOnSwitch`  | Defines whether unavailable columns are removed from a new index pattern. Default is `On`.  |
`discover:sampleSize`  | Defines the number of rows to show in a table. Default is `500`.  |
`discover:searchOnPageLoad`  | Defines whether a search is run when **Discover** first loads. The setting does not affect the loading of saved searches. Default is `On`.  |
`discover:sort:defaultOrder`  | Defines how to sort time-based index patterns. Default is `Descending`.  |
`doc_table:hideTimeColumn`  | Defines whether to hide the `Time` column in the **Discover** application and in all saved dashboard searches. Default is `Off`.  |
`doc_table:highlight`  | Defines whether to highlight results in the **Discover** application and saved searches on dashboards. Highlighting can make it easier to find and identify results, but it can also slow down requests when working with big documents. Default is `On`.  |

### Explore settings

The **Explore** section appears only when the Explore plugin is enabled (`explore.enabled: true` in `opensearch_dashboards.yml`).

Enabling Explore also sets `query:enhancements:enabled` and `home:useNewHomePage` to `On` and `theme:version` to `v9 (preview)`. You cannot change these three settings while Explore is enabled.
{: .note}

The following table describes the **Explore** settings.

Setting | Description
:--- | :---
`explore:asyncQueryPollInterval`  | Defines the time, in milliseconds, between status checks for queries that run asynchronously. Lower values show partial results sooner but send more requests. Default is `5000`.  |
`explore:defaultLogsColumns`  | Defines the columns that appear by default on the **Logs** page. Default is `body`, `severityText`, and `resource.attributes.service.name`.  |
`explore:defaultTraceColumns`  | (Experimental) Defines the columns that appear by default on the **Traces** page, which requires `explore.discoverTraces.enabled: true` in `opensearch_dashboards.yml`. Default is `spanId`, `status.code`, `attributes.http.status_code`, `resource.attributes.service.name`, `kind`, `name`, `durationNano`, and `durationInNanos`.  |
`explore:enableStreamingResults`  | Enables or disables streaming of PPL query results. When enabled, rows appear as the engine returns them, along with a live count of rows found and an option to stop the query. Queries that sort or aggregate data still return all results at once. Requires `queryEnhancements.ppl.streaming.enabled: true` in `opensearch_dashboards.yml`; otherwise, this setting has no effect. Default is `Off`.  |
`explore:experimental`  | Enables or disables the **Patterns** tab, the **Fields** tab, and the histogram **Breakdown** selector. For a description of each feature, see [Experimental features](#experimental-features). Default is `Off`.  |
`explore:logsBuilderModeOnly`  | Restricts the **Logs** query editor to the visual query builder. When enabled, code editing and AI-generated queries are disabled. This is a workspace-level setting and can only be configured in workspace settings. Requires `explore.logsQueryBuilder.enabled: true` in `opensearch_dashboards.yml`; otherwise, this setting has no effect. Default is `Off`.  |

#### Experimental features

The `explore:experimental` setting controls the following features:

- The **Patterns** tab on the **Logs** page groups log messages that have a similar structure. It supports PPL and SQL queries.
- The **Fields** tab on the **Logs** page lists the fields in the dataset with the type, document count, and number of distinct values for each one. Expand a field to see details such as its top values, minimum and maximum, or date range, depending on the field type. This tab supports PPL queries only.
- The **Breakdown** selector above the histogram splits the histogram by the values of a string field that you choose.

### Notifications settings

The following table describes the **Notifications** settings.

Setting | Description
:--- | :---
`notifications:banner`  | Defines the custom banner for temporary user notifications. Supports [Markdown](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax).  |
`notifications:lifetime:banner`  | Defines the display duration for banner notifications. Default is `3000000` milliseconds. Set field to `Infinity` to disable notifications.  |
`notifications:lifetime:error`  | Defines the display duration for error notifications. Default is `300000` milliseconds. Set field to `Infinity` to disable notifications.  |
`notifications:lifetime:info`  | Defines the display duration for information notifications. Default is `5000` milliseconds. Set field to `Infinity` to disable notifications.  |
`notifications:lifetime:warning`  | Defines the display duration for warning notifications. Default is `10000` milliseconds. Set field to `Infinity` to disable notifications.

### Search settings

The following table describes the **Search** settings.

Setting | Description
:--- | :--- 
`courier:batchSearches`  | Enables or disables how dashboard panels load. When disabled, panels load individually, and search requests end when the user navigates away or updates the query. When enabled, all panels load together when all data is loaded, and searches do not end. Default is `Off`.  |
`courier:customRequestPreference`  | Specifies whether to use the [request preference]({{site.url}}{{site.baseurl}}/api-reference/popular-api/) with the `custom` setting. Default is `_local`.  |
`courier:ignoreFilterIfFieldNotInIndex`  | Enables or disables support for dashboards that contain visualizations using different indexes. When disabled, all filters are applied to all visualizations. When enabled, visualization filters are ignored if the visualization's index does not contain the field being filtered. Default is `Off`.  |
`courier:maxConcurrentShardRequests`  | Defines the maximum number of concurrent shard requests that OpenSearch Dashboards can initiate for `_msearch` requests. Set to `0` to disable the setting and to use the default value set by OpenSearch. Default is `0`.  |
`courier:setRequestPreference`  | Defines which shards handle your search requests. Options include **Session ID**, **Custom**, and **None**. **Session ID** restricts operations so that all search requests run on the same shard and reuses shard caches across requests, which can improve performance. **Custom** is used to define your own preference. Use `courier:customRequestPreference` to customize your preference value. **None** means that no preference is set. This option can provide better performance because requests can be spread across all shard copies. However, results might be inconsistent because different shards might be in different refresh states. Default is `Session ID`.  |
`query:enhancements:enabled`  | (Experimental) Enables or disables query enhancements. When enabled, you can query data using PPL and SQL in the query editor, select indexes and index patterns in the dataset selector, and save the selected dataset as part of a saved query. When disabled, only production-ready query languages are available. Requires a page reload. When Explore is enabled, this setting is always `On` and cannot be changed. Default is `Off`.  |
`query:enhancements:indexPruning`  | Defines whether the time range selected in the date picker is sent as separate fields in addition to the filter in the query text so that the cluster can skip indexes that cannot contain data in that range. Results are the same either way. Disable this setting if a field mapped only in skipped indexes must resolve. Whether the cluster prunes indexes is controlled by the `plugins.query.pruning.enabled` cluster setting. Default is `On`.  |
`query:enhancements:pplLint:rules`  | Defines which problems the query editor flags in PPL queries and how severe each one is. Requires `queryEnhancements.ppl.lint.enabled: true` in `opensearch_dashboards.yml`; otherwise, this setting has no effect. For the format and the list of rules, see [PPL lint rules](#ppl-lint-rules).  |
`query:enhancements:runtimePplGrammar`  | (Experimental) Defines whether autocomplete and validation use the PPL grammar fetched from the data source at runtime. When disabled, the grammar bundled with OpenSearch Dashboards is used. Requires `query:enhancements:enabled` and a page reload. Default is `On`.  |
`query:enhancements:suggestValues`  | (Experimental) Enables or disables suggestions for field values in the query editor. OpenSearch Dashboards queries the data source for the most frequent values of a field and suggests those first. Requires `query:enhancements:enabled` and a page reload. Default is `On`.  |
`query:enhancements:suggestValuesLimit`  | (Experimental) Defines the maximum number of values fetched for each field when `query:enhancements:suggestValues` is enabled. Requires `query:enhancements:enabled` and a page reload. Default is `200`.  |
`search:includeAllFields`  | (Experimental) Defines whether the `"fields": ["*"]` property is added to the search request body. Default is `Off`.  |
`search:includeFrozen`  | Specifies whether to include frozen indexes in search results. If enabled, frozen indexes are included in search results. Searching through frozen indexes can increase the search time. Default is `Off`.  |
`search:maxRecentDatasets`  | Defines the maximum number of datasets shown in the recent datasets list of the dataset selector. Default is `4`.  |

#### PPL lint rules

The `query:enhancements:pplLint:rules` setting is a JSON object. Each entry in the `rules` array contains the following fields:

- `id`: The rule name.
- `enabled`: Whether the rule runs (`true` or `false`).
- `severity`: (Optional) `error`, `warning`, or `info`. The severity of `division-by-zero`, `agg-on-text`, and `type-mismatch-numeric` cannot be lower than `warning`.

Rules that you leave out of the array keep their default values. For example, the following value enables `head-without-sort` and disables `rex-scan-cost`:

```json
{
  "mode": "fast",
  "rules": [
    { "id": "head-without-sort", "enabled": true, "severity": "warning" },
    { "id": "rex-scan-cost", "enabled": false }
  ]
}
```
{% include copy.html %}

The `mode` field applies to the `operation-not-pushed` and `operation-pushed-as-script` rules. In `fast` mode (the default), these rules flag a command only when they can identify it without sending additional requests. In `thorough` mode, they send additional explain requests to find the exact command.

The following table describes the available rules.

Rule | What it flags | Default | Default severity
:--- | :--- | :--- | :---
`head-without-sort`  | `head` is used without a preceding `sort`, so the query can return different rows each time it runs.  | Off  | `info`  |
`division-by-zero`  | A value is divided by zero, which returns `null` instead of an error.  | On  | `warning`  |
`unsupported-window-function-in-eventstats`  | A window function is not supported in `eventstats` or `streamstats`.  | On  | `error`  |
`multisearch-min-subsearch`  | `multisearch` has fewer than two subsearches.  | On  | `error`  |
`disabled-join-type`  | A `right`, `full`, or `cross` join is used, but the `plugins.calcite.all_join_types.allowed` cluster setting is not known to be enabled.  | Off  | `warning`  |
`dedup-consecutive-unsupported`  | `dedup` is used with `consecutive=true`, which runs on an older query engine and can be slower.  | Off  | `warning`  |
`union-min-datasets`  | `union` has fewer than two datasets.  | On  | `error`  |
`replace-wildcard-asymmetry`  | The replacement string in `replace` contains wildcards (`*`), but not the same number as the search pattern.  | On  | `error`  |
`field-validation`  | A field does not exist in the dataset and is not created earlier in the query.  | On  | `error`  |
`agg-on-text`  | A numeric aggregation is applied to a text field.  | On  | `warning`  |
`flat-object-subfield`  | The query references a `flat_object` field or one of its subfields, which PPL cannot search.  | Off  | `error`  |
`type-mismatch-numeric`  | A numeric field is compared to a text value, so no records match.  | On  | `warning`  |
`invalid-capture-group-name`  | A regular expression contains an invalid capture group name.  | On  | `error`  |
`operation-not-pushed`  | A filter, aggregation, or sort runs after the index scan, so OpenSearch must read and return all of its input rows first.  | Off  | `warning`  |
`operation-pushed-as-script`  | A filter or sort runs as a script on every candidate document instead of as a native index query.  | Off  | `info`  |
`enabled-false-object`  | The query references a field inside an object mapped with `enabled: false`. PPL returns `null` for these fields.  | On  | `warning`  |
`wildcard-source-zero-match`  | The wildcard pattern in `source` does not match any index.  | On  | `warning`  |
`rex-scan-cost`  | `rex`, `parse`, or `grok` extracts a pattern from a text field, which processes every input row even when nothing matches.  | On  | `info`  |
`command-suggestion`  | A command is mistyped. The editor shows a "Did you mean ...?" hint.  | On  | N/A  |

### Timeline settings

The following table describes the **Timeline** settings.

Setting | Description
:--- | :--- 
`timeline:es.default_index`  | Defines the default OpenSearch index to be searched with the `.opensearch()` function. If not set, then the `.opensearch()` function will search all indexes. Default is `_all`.  | 
`timeline:es.timefield`  | Defines the default timestamp field when using the `.opensearch()` function. Default is `@timestamp`.  |
`timeline:graphite.url`  | (Experimental) Defines the graphite host URL.  |
`timeline:max_buckets`   | Defines the maximum number of buckets that a single data source can return. Default is `2000`.  |
`timeline:min_interval`  | Defines the minimum interval to calculate when using the `auto` interval. Default is `1ms`.  |
`timeline:quandl.key`  | (Experimental) Defines your unique identifier (API key) that allows you to access Quandl's data.  |
`timeline:target_buckets`  | Defines the number of buckets that OpenSearch Dashboards attempts to use when calculating automatic intervals in visualizations. Default is `200`.  |

### VisBuilder settings

The following table describes the **VisBuilder** settings.

Setting | Description
:--- | :---
`visbuilder:enableVega`  | Enables or disables rendering VisBuilder visualizations using Vega. Requires a page reload. Default is `Off`.  |

### Visualization settings

The following table describes the **Visualization** settings.

Setting | Description
:--- | :--- 
`visualization:colorMapping`  | Assigns colors to values within visualizations. Default is `{"Count":"#54B399"}`.  |
`visualization:dimmingOpacity`  | Defines the opacity of chart items that are dimmed when another chart element is highlighted. The lower the value, the more the highlighted element will stand out. The value must be between `0` and `1`. Default is `0.5`.  |
`visualization:enablePluginAugmentation`  | Enables or disables access to plugin functionality through line chart visualizations. Default is `On`.  |
`visualization:enablePluginAugmentation.maxPluginObjects`  | Defines the maximum number of associated augmentations per visualization. Default is `10`. Associating more than 10 plugin resources per visualization can cause performance issues.  |
`visualization:heatmap:maxBuckets`  | Defines the maximum number of buckets that a single data source can return in a heat map visualization. A higher number of buckets can negatively impact browser rendering performance. Default is `50`. |
`visualization:regionmap:customVectorMapMaxSize`  | Defines the maximum number of features that can be loaded from a custom vector map. Default is `1000`.  |
`visualization:regionmap:showWarnings`  | Specifies whether a warning is shown when terms cannot be joined to a shape on a region map. Default is `On`.  |
`visualization:tileMap:WMSdefaults`  | Defines the default [properties](https://leafletjs.com/reference.html#wmstilelayer) for the Web Map Service (WMS) map server in coordinate maps. Default is `enabled: false`.  |
`visualization:tileMap:maxPrecision`  | Defines the maximum geohash precision that can be displayed on maps, with 7 being high, 10 being very high, and 12 being the maximum. Default is `7`.  |
`visualize:disableBucketAgg`  | Deactivates specific bucket aggregations in visualizations. The setting takes a comma-separated list of bucket aggregation names, such as `significant_terms` and `terms`.  |
`visualize:enableLabs`  | Enables or disables experimental visualizations. When enabled, you can create, view, and edit experimental visualizations. When disabled, you can only use production-ready visualizations. Default is `On`.  |
