---
layout: default
title: Exploring data with Discover
parent: Exploring data
nav_order: 10
has_children: true
has_toc: false
---

# Exploring data with Discover

You can use the **Discover** application in **OpenSearch Dashboards** to explore and visualize your data in OpenSearch.

If you're new to the Discover application, see [Explore the Discover application]({{site.url}}{{site.baseurl}}/dashboards/getting-started/explore-discover/) for a hands-on introduction using sample data.
{: .tip}

## Prerequisites

The examples on this page use the [**Sample flight data**](https://playground.opensearch.org/app/home#/tutorial_directory) dataset that is already installed in [OpenSearch Playground](https://playground.opensearch.org/app/home#/).

If you've installed a local OpenSearch Dashboards instance, add the sample data by following these steps:

1. On the OpenSearch Dashboards home page, select **Add sample data**.
2. In the **Sample flight data** panel, select **Add data**.

For more information, see [Adding sample data]({{site.url}}{{site.baseurl}}/dashboards/getting-started/data-setup/#add-sample-data).

## Navigating the Discover application UI

The following image shows the main components of the **Discover** application.

![Discover app default page]({{site.url}}{{site.baseurl}}/images/dashboards/discover-app-panel-callouts.png)

- The _application menu_ (A) contains options for creating, saving, opening, and sharing searches and for inspecting the search requests.
- The _field select_ tool (B) determines which fields display in the **Discover** application panel. See [Using the field select tool]({{site.url}}{{site.baseurl}}/dashboards/discover/field-select/).
- The _time filter_ (C) selects the time range of the documents to display. See [Using the time filter]({{site.url}}{{site.baseurl}}/dashboards/discover/time-filter/).
- The _search_ bar (D) enables selection of data using a query language search. See [Using the search bar]({{site.url}}{{site.baseurl}}/dashboards/discover/search-bar/).
- The _filter_ tool (E) provides a graphical interface for filtering documents by field values and ranges. See [Using the filter tool]({{site.url}}{{site.baseurl}}/dashboards/discover/filter-tool/).
- The **Discover** _application panel_ displays the following elements:
  - The _date range display_ (F) specifies and selects a date-time range and determines the scale of the timeline visualization.
  - The _timestamp histogram_ (G) displays the count of documents per time interval.
  - The **Results** table (H) displays summaries of the selected documents. You can expand each document and view it in tabular or JSON form.

  If no documents are selected, then the application panel displays a **No Results** message. This often happens with the OpenSearch Dashboards sample data because all data falls outside the time filter interval.
  {: .note}

  The time filter interval defaults to **Last 15 minutes**. To include more data, expand the time range. For more information, see [Selecting a time range]({{site.url}}{{site.baseurl}}/dashboards/discover/time-filter/#selecting-a-time-range).
  {: .note}

## Viewing the Results table

The **Results** table displays the selected data. Each row represents a single document, and each column contains document attributes.

By default, the table shows the **Time** column and a `_source` column containing all attributes of each selected document.

To display documents in the **Discover** application, follow these steps:

1. Select the {::nomarkdown}<img src="{{site.url}}{{site.baseurl}}/images/icons/menu-icon.png" class="inline-icon" alt="menu icon"/>{:/} (menu) icon, and then go to **OpenSearch Dashboards** > **Discover**.

1. From the dropdown list at the top of the field select tool, select the index pattern that you want to work with. See [Selecting an index pattern]({{site.url}}{{site.baseurl}}/dashboards/discover/field-select/#selecting-an-index-pattern).

   For this example, select `opensearch_dashboards_sample_data_flights`.

1. Use the time filter to select the time interval of interest. See [Selecting a time range]({{site.url}}{{site.baseurl}}/dashboards/discover/time-filter/#selecting-a-time-range).

   For this example, select **Last 1 year**.

   The following image shows the resulting display in the Discover app.

   ![Discover interface showing search of flight sample data for last 90 days]({{site.url}}{{site.baseurl}}/images/dashboards/discover-display-flight-data-3-mo.png){: width="95%" }

1. In the timestamp histogram, drag across the narrow band of data, as shown in the following image.

   ![Discover interface showing drag-select]({{site.url}}{{site.baseurl}}/images/dashboards/discover-drag-select.png){: width="95%" }

   The data adjusts to span the width of the data display, and the scale adjusts automatically.

   Selecting a date range interactively results in an absolute time interval.
   {: .note}

1. From the dropdown list in the date range display, select **Auto**.

   The resulting view should look like the following image.

   ![Discover interface showing flight sample data scaled to display width]({{site.url}}{{site.baseurl}}/images/dashboards/discover-display-flight-data-adjusted.png){: width="95%" }


## Filtering documents

You can filter the documents in the selected index pattern in the following ways:

- By further refining the time interval
- By entering a query language query
- By selecting attribute values in a menu-based filter tool

You can save any combination of these filters and reapply them later to the same or a different index pattern. See [Saving a query]({{site.url}}{{site.baseurl}}/dashboards/discover/search-bar/#saving-a-query).


### Refining the time interval

The **Discover** application displays only the documents that are included in the time filter's time interval. The time interval can be _relative_ (a fixed window of time relative to _now_), or _absolute_ (between two fixed times).

Some tools for changing the time interval are demonstrated in the previous example. To learn about others, see [Using the time filter]({{site.url}}{{site.baseurl}}/dashboards/discover/time-filter/).


### Entering a query

You can filter documents by entering a query string in the search bar using one of the following query languages:

- [Dashboards Query Language (DQL)]({{site.url}}{{site.baseurl}}/dashboards/discover/dql/) is the default query language in the search bar and is available only in OpenSearch Dashboards.
- [Query string query language (Lucene)]({{site.url}}{{site.baseurl}}/query-dsl/full-text/query-string/) is based on the [Apache Lucene](https://lucene.apache.org/core/{{site.lucene_version}}/queryparser/org/apache/lucene/queryparser/classic/package-summary.html#package-description) query language.

To filter documents using the search bar, see [Using the search bar]({{site.url}}{{site.baseurl}}/dashboards/discover/search-bar/).

For example, using the _flights_ sample data, enter the following DQL search:

```
Carrier: "OpenSearch-Air"
```

### Selecting attribute values

You can use the filter tool to add any number of discrete filters based on attribute values.

You can turn filters on or off individually or all at once and reverse the inclusion-exclusion status of any filter. You can also pin filters so that they apply in the **Dashboards** and **Visualize** applications.

To use the filter tool, see [Using the filter tool]({{site.url}}{{site.baseurl}}/dashboards/discover/filter-tool/).

For example, using the _flights_ sample data, use the filter tool to enter the filter shown in the following image.

![A data filter]({{site.url}}{{site.baseurl}}/images/dashboards/filter-cancelled-true.png){: width="100" }


## Choosing data fields

By default, the **Discover** application displays all the fields in a document. You can choose to display one, more, or all fields in the **Results** table.

To choose the fields to display in the **Results** table, see [Using the field select tool]({{site.url}}{{site.baseurl}}/dashboards/discover/field-select/).

For example, select **Dest**, **FlightDelayMin**, and **FlightDelayType** in the field select tool. The **Results** table now displays only those fields in addition to the **Time** column.


## Sorting documents

By default, the **Results** table sorts documents by the index pattern's time field in descending order, with the newest documents first. If the index pattern has no time field, the table sorts documents by relevance score. To change the default sort direction, go to **Dashboards Management** > **Advanced settings** and update the **Default sort direction** (**discover:sort:defaultOrder**) setting. For more information, see [Advanced settings]({{site.url}}{{site.baseurl}}/dashboards/management/advanced-settings/#discover-settings).

Each sort that you add applies after the sorts that are already in effect. Because the default time sort stays first, documents with different timestamps keep their time order. To sort the documents in the **Results** table by a different field, follow these steps:

1. Add the field to the **Results** table as a column. For more information, see [Choosing data fields](#choosing-data-fields).
1. Hover over the column heading and select the sort icon. The field is added to the sort order in ascending order.
1. Hover over the **Time** column heading and select the sort icon to remove the time sort. The table now sorts documents by the field that you selected.

To change the sort direction, select the sort icon again. To sort by multiple fields, select the sort icon in each column in the order in which you want the sorts to apply. The table sorts documents by the first field and uses each additional field to order documents that have the same value in the preceding fields. To remove a field from the sort order, select its sort icon until the tooltip displays **Stop sorting on** followed by the field name. You can't remove the last remaining sort.

The sort icon appears only for fields that can be sorted. You can't sort by the `_source` column.

DQL and query string queries filter documents but don't change their order.
{: .note}

## Examining a document

To expand a single document and see a detailed view in the **Results** table, follow these steps:

1. In the **Results** table, select the {::nomarkdown}<img src="{{site.url}}{{site.baseurl}}/images/icons/arrow-right-icon.png" class="inline-icon" alt="expand icon"/>{:/} (right arrow) icon at the start of the document's row. The document's fields are displayed below the row in the **Expanded document** area.

1. (Optional) To display the document in JSON format, select the **JSON** tab.

1. To return to the (default) tabular view, select the **Table** tab.

1. (Optional) To view documents preceding or following the current document, select **View surrounding documents**.

   The document is displayed in a new browser tab or window, along with the five documents before and after it. To change the number of surrounding documents, update the **Context size** (**context:defaultSize**) setting. For more information, see [Advanced settings]({{site.url}}{{site.baseurl}}/dashboards/management/advanced-settings/#discover-settings).

   The number of surrounding documents is fewer if there are fewer documents immediately before or after.
   {: .note}

1. (Optional) To view the expanded document in isolation, select **View single document**.

   The expanded document is displayed in a new browser tab or window.

1. To collapse the expanded document, select the {::nomarkdown}<img src="{{site.url}}{{site.baseurl}}/images/icons/arrow-down-icon.png" class="inline-icon" alt="collapse icon"/>{:/} (down arrow) icon at the start of the row.


## Visualizing data fields

To visualize a data field, follow these steps:

1. In the field select list, hover over the field that you want to visualize.

1. Select the {::nomarkdown}<img src="{{site.url}}{{site.baseurl}}/images/icons/inspect-icon.png" class="inline-icon" alt="inspect icon"/>{:/} (inspect) icon to the right of the field name.

   The **Top 5 values** popover is displayed, as shown in the following image.
   
   ![top 5 values popover]({{site.url}}{{site.baseurl}}/images/dashboards/top-5-values.png){: width="51%" }

1. In the **Top 5 values** popover, select **Visualize**. The **Visualize** application opens and displays a default visualization of the selected field.

   See [Building data visualizations]({{site.url}}{{site.baseurl}}/dashboards/visualize/visualize-app/) to learn how to edit the visualization display.


## Exporting data

You can export data from the **Results** table to a CSV file or copy a JSON object representing a single document. To export the same data on a schedule or from a script, save your query as a saved search and generate a CSV report from it. For more information, see [Reporting API]({{site.url}}{{site.baseurl}}/dashboards/reporting/api/).

### Downloading data to a CSV file

To download a CSV-formatted file of data from the **Results** table, follow these steps:

1. Filter the data to the documents you want to export as described in [Filtering documents](#filtering-documents).

1. Choose the data fields you want to export as described in [Choosing data fields](#choosing-data-fields).

1. Select **Download as CSV**.

1. In the **Download as CSV** popover, select **Visible** to download only the documents displayed in the table or **Max available** to download all selected documents, up to 10,000. The **Max available** option appears only when more documents match than the table displays.

1. Select **Download CSV**.

   The data is written to a CSV file at the file system's default location.

   If the selected fields include objects or arrays, their values are downloaded as JSON objects. To download discrete CSV values, select only single-value fields.
   {: .tip}

### Copying a JSON representation of a document

To copy a JSON representation of a document, follow these steps:

1. Expand the document in the **Results** table. See [Examining a document](#examining-a-document).

1. Select the **JSON** tab to view the document in JSON format.

1. Select the {::nomarkdown}<img src="{{site.url}}{{site.baseurl}}/images/icons/copy-icon.png" class="inline-icon" alt="copy icon"/>{:/} (copy) icon in the upper right of the JSON display area.

## Setting alerts

You can set thresholds for data values and then set alerts to notify you when your data exceeds your thresholds.

To learn about creating and managing alerts, see [Alerting dashboards and visualizations]({{site.url}}{{site.baseurl}}/observing-your-data/alerting/dashboards-alerting/).

