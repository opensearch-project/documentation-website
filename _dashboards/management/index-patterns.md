---
layout: default
title: Index patterns
parent: Connecting data sources
nav_order: 10
---

# Index patterns

An _index pattern_ references one or more indexes, data streams, or index aliases. For example, an index pattern can match the log index for a single day or all of your log indexes.

Almost every OpenSearch Dashboards application that queries or displays data, including Discover, Visualize, and Dashboards, requires an index pattern, so creating one is usually your first step after you index data. The index pattern defines the indexes from which the data is retrieved and the way the fields are formatted. If you store data in multiple indexes, your visualizations retrieve data from all indexes that match the index pattern.

## Prerequisites

Before you can create an index pattern, your data must be indexed. To learn about indexing your data in OpenSearch, see [Managing indexes]({{site.url}}{{site.baseurl}}/im-plugin/).

To create or modify index patterns in a cluster that uses the Security plugin, your role must have the following permissions:

- The `kibana_user` role (or equivalent), which grants access to OpenSearch Dashboards.
- The `read` index permission for the indexes that the index pattern matches. OpenSearch Dashboards uses this permission to list the matching indexes and retrieve their fields. For more information, see [Index-level action groups]({{site.url}}{{site.baseurl}}/security/access-control/default-action-groups/#index-level-action-groups).
- If multi-tenancy is enabled, the `kibana_all_write` tenant permission for the tenant in which you want to create the index pattern. A role that has the `kibana_all_read` tenant permission can view the tenant's index patterns but can't create or modify them. For more information, see [Give roles access to tenants]({{site.url}}{{site.baseurl}}/security/multi-tenancy/multi-tenancy-config/#give-roles-access-to-tenants).

For more information about the `kibana_user` role, see [Predefined roles]({{site.url}}{{site.baseurl}}/security/access-control/users-roles/#predefined-roles). If you don't have these permissions, contact your administrator.

## Creating an index pattern

If you added sample data, you have index patterns that you can use to analyze that data. To create an index pattern for your own data, follow these steps.

### Step 1: Define the index pattern

1. Select the {::nomarkdown}<img src="{{site.url}}{{site.baseurl}}/images/icons/menu-icon.png" class="inline-icon" alt="menu icon"/>{:/} (menu) icon, and then go to **Management** > **Dashboards Management** > **Index patterns**.
2. Select **Create index pattern**.
3. In the **Index pattern name** field, enter a name for your index pattern. When you start typing, OpenSearch Dashboards adds a wildcard (`*`) to the end of the name so that the pattern matches multiple indexes. The indexes, data streams, and aliases that match the pattern are listed below the field. To exclude some of the matching indexes, see [Excluding indexes from an index pattern](#excluding-indexes-from-an-index-pattern).
4. (Optional) In the **Display name** field, enter a name for OpenSearch Dashboards to display for this index pattern. If you leave this field empty, OpenSearch Dashboards displays the index pattern name.
5. (Optional) To match system and hidden indexes, turn on **Include system and hidden indices**.
6. Select **Next step**.

The following image shows the index pattern `security*`, which matches three indexes.

![Index pattern step 1 UI ]({{site.url}}{{site.baseurl}}/images/dashboards/index-patterns-step1.png){: width="700" }

### Step 2: Configure the settings

1. In the **Time field** list, select the date field to use for time filtering, for example, `@timestamp`. The list contains the date fields in the matching indexes, so if your indexes don't have an `@timestamp` field, select another date field, such as the time an event or order occurred. The [time filter]({{site.url}}{{site.baseurl}}/dashboards/discover/time-filter/) applies only to this field. If your indexes don't contain a date field, or you don't want to filter by time, select **I don't want to use the time filter**. OpenSearch Dashboards then returns all data in the matching indexes. You can't change the time field after you create the index pattern.

2. (Optional) To assign your own ID to the index pattern, select **Show advanced settings** and enter the ID in the **Custom index pattern ID** field. If you leave this field empty, OpenSearch Dashboards generates a unique ID.

3. Select **Create index pattern**. The following image shows this step.

    ![Index pattern step 2 UI ]({{site.url}}{{site.baseurl}}/images/dashboards/index-pattern-step2.png){: width="700" }

After you create the index pattern, OpenSearch Dashboards opens the index pattern page, which lists the fields in the matching indexes along with their data types and properties, as shown in the following image.

![Index pattern table UI ]({{site.url}}{{site.baseurl}}/images/dashboards/index-pattern-table.png){: width="700" }

## Excluding indexes from an index pattern

To exclude indexes that match a wildcard, add a comma to the index pattern name, followed by a minus sign (`-`) and the indexes to exclude. For example, the `logs-*,-logs-archive*` index pattern matches all indexes starting with `logs-` except those starting with `logs-archive`.

The list of matching indexes below the **Index pattern name** field doesn't include the excluded indexes, so you can verify the exclusion before you create the index pattern.

## Managing index patterns

To manage an existing index pattern, select the {::nomarkdown}<img src="{{site.url}}{{site.baseurl}}/images/icons/menu-icon.png" class="inline-icon" alt="menu icon"/>{:/} (menu) icon, go to **Management** > **Dashboards Management** > **Index patterns**, and then select the index pattern.

### Changing the matched indexes

You can't edit the name of an index pattern, so you can't change the indexes it matches. To remove indexes from an index pattern, delete the index pattern and create a new one that [excludes them](#excluding-indexes-from-an-index-pattern).

Visualizations, dashboards, and saved searches refer to an index pattern by its ID. To use the new index pattern in existing visualizations, dashboards, and saved searches, assign it the same ID as the deleted index pattern in the **Custom index pattern ID** field when you [configure the settings](#step-2-configure-the-settings). The ID of an index pattern is the last part of its page URL, after `/patterns/`.

### Deleting an index pattern

To delete an index pattern, follow these steps:

1. On the index pattern page, select the {::nomarkdown}<img src="{{site.url}}{{site.baseurl}}/images/icons/trash-icon.png" class="inline-icon" alt="trash icon"/>{:/} (trash) icon.
2. In the **Delete index pattern?** dialog, select **Delete**.

Deleting an index pattern doesn't delete the indexes or data that it matches. Visualizations and saved searches that use the deleted index pattern can't be opened until you create an index pattern with the same ID. For more information, see [Changing the matched indexes](#changing-the-matched-indexes).

To delete multiple index patterns at once, follow these steps:

1. Go to **Management** > **Dashboards Management** > **Saved objects**.
2. From the **Type** list, select **index-pattern**.
3. Select the checkboxes next to the index patterns that you want to delete, and then select **Delete**.
4. In the **Delete assets** dialog, review the list and select **Delete**.

## Best practices

Consider the following best practices when creating index patterns:

- Make your index patterns specific. An index pattern that matches all indexes starting with a certain prefix, for example, `my-index-*`, is easier to query and analyze than an index pattern that matches all indexes.
- Use wildcards sparingly. Wildcards are useful for matching multiple indexes, but broad wildcards make your index patterns harder to manage.
- Test your index patterns. In step 1, check the list of matching sources to ensure that the index pattern matches the correct indexes.

## Next steps

- [Understand your data through visuals]({{site.url}}{{site.baseurl}}/dashboards/visualize/visualize-app/).
- [Dig into your data]({{site.url}}{{site.baseurl}}/dashboards/discover/index-discover/).
