# Comps App - Redfin Sales Comps to Excel

A React application that fetches sold property listings from the Redfin API (via HasData) with advanced filtering options and exports them to an Excel file.

## Features

- Fetch Redfin sold listings by zipcode/keyword
- Filter by sales time period (Last 3, 6, or 12 months)
- Filter by product type (Condo, Single Family, Multi-Family, Townhouse, Land, etc.)
- Real-time filtering - adjust filters after fetching data
- Export filtered results to Excel (.xlsx) format
- Modern, responsive UI with gradient design
- Preview filtered results before export

## Setup

1. Install dependencies:
```bash
npm install
```

2. Get your API key from [HasData](https://hasdata.com). Sign in and copy your API key from account settings.

3. Start the development server:
```bash
npm start
```

The app will open at `http://localhost:3000`

## Usage

1. Enter your HasData API key in the form
2. Enter a zipcode or keyword (default: 33321)
3. Select sales time period (Last 12, 6, or 3 months)
4. Select product type (All, Condo/Co-op, Single Family Residential, Multi-Family, etc.)
5. Optionally enter a page number for pagination
6. Click "Fetch Sales Data" to retrieve sold listings
7. Adjust filters as needed - results update automatically
8. Click "Export to Excel" to download the filtered results

## Filtering

The app filters sold listings based on:
- **Time Period**: Only includes sales within the selected time frame (3, 6, or 12 months)
- **Product Type**: Matches property types including variations (e.g., "Condo" matches "Condo/Co-op", "Single Family" matches "Single Family Residential")

Filters can be adjusted after fetching data without making a new API call.

## API Information

This app uses the [HasData Redfin Listing API](https://docs.hasdata.com/apis/redfin/listing).

**Required Parameters:**
- `keyword`: Zipcode or search keyword
- `type`: Set to `sold` to fetch sales data

**Optional Parameters:**
- `page`: Page number for pagination

**Authentication:**
- API key must be provided in the `x-api-key` header

## Excel Export

- Exports only the filtered results
- Filename includes: keyword, time period, product type, and date
- Format: `redfin_sales_{keyword}_{timePeriod}mo_{productType}_{date}.xlsx`
- Automatically adjusts column widths for readability

## Technologies Used

- React 18
- Axios (HTTP client)
- XLSX (Excel file generation)
- React Scripts (build tooling)

## Notes

- The app fetches sold listings and filters them client-side
- Make sure you have a valid HasData API key to use this application
- Filtering is performed on common date fields: `soldDate`, `saleDate`, `dateSold`, `closingDate`
- Product type matching is case-insensitive and handles variations

