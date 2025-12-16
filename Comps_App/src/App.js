import React, { useState } from 'react';
import axios from 'axios';
import * as XLSX from 'xlsx';
import './App.css';

function App() {
  const [keyword, setKeyword] = useState('33321');
  const [timePeriod, setTimePeriod] = useState('12');
  const [productType, setProductType] = useState('All');
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState('');
  const [data, setData] = useState(null);
  const [filteredData, setFilteredData] = useState(null);
  const [error, setError] = useState(null);

  const productTypes = [
    'All',
    'Condo/Co-op',
    'Single Family Residential',
    'Multi-Family',
    'Townhouse',
    'Land',
    'Mobile/Manufactured',
    'Other'
  ];

  const filterListings = (listings) => {
    if (!listings || !Array.isArray(listings)) {
      return [];
    }

    const now = new Date();
    const monthsAgo = parseInt(timePeriod, 10);
    const cutoffDate = new Date(now.getFullYear(), now.getMonth() - monthsAgo, now.getDate());

    return listings.filter((listing) => {
      // Filter by time period (sold date)
      let soldDate = null;
      if (listing.soldDate) {
        soldDate = new Date(listing.soldDate);
      } else if (listing.saleDate) {
        soldDate = new Date(listing.saleDate);
      } else if (listing.dateSold) {
        soldDate = new Date(listing.dateSold);
      } else if (listing.closingDate) {
        soldDate = new Date(listing.closingDate);
      }

      const isWithinTimePeriod = !soldDate || soldDate >= cutoffDate;

      // Filter by product type
      let listingProductType = listing.propertyType || listing.productType || listing.type || '';
      const matchesProductType = 
        productType === 'All' || 
        listingProductType.toLowerCase().includes(productType.toLowerCase()) ||
        (productType === 'Condo/Co-op' && (listingProductType.toLowerCase().includes('condo') || listingProductType.toLowerCase().includes('co-op'))) ||
        (productType === 'Single Family Residential' && (listingProductType.toLowerCase().includes('single') || listingProductType.toLowerCase().includes('house'))) ||
        (productType === 'Multi-Family' && (listingProductType.toLowerCase().includes('multi') || listingProductType.toLowerCase().includes('duplex') || listingProductType.toLowerCase().includes('triplex')));

      return isWithinTimePeriod && matchesProductType;
    });
  };

  const extractListings = (responseData) => {
    if (Array.isArray(responseData)) {
      return responseData;
    } else if (responseData?.data && Array.isArray(responseData.data)) {
      return responseData.data;
    } else if (responseData?.listings && Array.isArray(responseData.listings)) {
      return responseData.listings;
    } else if (responseData?.results && Array.isArray(responseData.results)) {
      return responseData.results;
    } else {
      const keys = Object.keys(responseData);
      const arrayKey = keys.find(key => Array.isArray(responseData[key]));
      if (arrayKey) {
        return responseData[arrayKey];
      }
    }
    return [];
  };

  const fetchListings = async () => {
    if (!apiKey) {
      setError('Please enter your API key');
      return;
    }

    setLoading(true);
    setLoadingProgress('Starting to fetch all pages...');
    setError(null);
    setData(null);
    setFilteredData(null);

    try {
      let allListings = [];
      let page = 1;
      let hasMorePages = true;
      const maxPages = 100; // Safety limit to prevent infinite loops

      while (hasMorePages && page <= maxPages) {
        setLoadingProgress(`Fetching page ${page}...`);

        const params = {
          keyword,
          type: 'sold',
          page: page.toString(),
        };

        const response = await axios.get('https://api.hasdata.com/scrape/redfin/listing', {
          params,
          headers: {
            'x-api-key': apiKey,
            'Content-Type': 'application/json',
          },
        });

        const pageListings = extractListings(response.data);

        if (pageListings.length === 0) {
          hasMorePages = false;
        } else {
          allListings = [...allListings, ...pageListings];
          page++;
          
          // Small delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 300));
        }
      }

      setLoadingProgress(`Fetched ${allListings.length} total listings from ${page - 1} page(s)`);

      // Store all listings
      setData(allListings);
      
      // Apply filters
      const filtered = filterListings(allListings);
      setFilteredData(filtered);
      
      setLoadingProgress('');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to fetch listings');
      console.error('Error fetching listings:', err);
      setLoadingProgress('');
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    const dataToExport = filteredData || [];
    
    if (dataToExport.length === 0) {
      setError('No filtered data to export');
      return;
    }

    try {
      // Create a worksheet from the filtered data
      const ws = XLSX.utils.json_to_sheet(dataToExport);
      
      // Set column widths for better readability
      const colWidths = Object.keys(dataToExport[0] || {}).map(key => ({
        wch: Math.max(key.length, 15)
      }));
      ws['!cols'] = colWidths;
      
      // Create a workbook and add the worksheet
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Redfin Listings');

      // Generate filename with filters
      const productTypeSlug = productType === 'All' ? 'all' : productType.toLowerCase().replace(/[^a-z0-9]/g, '_');
      const filename = `redfin_sales_${keyword}_${timePeriod}mo_${productTypeSlug}_${new Date().toISOString().split('T')[0]}.xlsx`;

      // Write the file
      XLSX.writeFile(wb, filename);
    } catch (err) {
      setError('Failed to export to Excel: ' + err.message);
      console.error('Error exporting to Excel:', err);
    }
  };

  return (
    <div className="App">
      <div className="container">
        <header className="app-header">
          <h1>🏠 Redfin Sales Comps</h1>
          <p className="subtitle">Export property sales data to Excel</p>
        </header>
        
        <div className="form-section">
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="apiKey">
                <span className="label-icon">🔑</span>
                API Key *
              </label>
              <input
                type="password"
                id="apiKey"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Enter your HasData API key"
                className="input-field"
              />
            </div>

            <div className="form-group">
              <label htmlFor="keyword">
                <span className="label-icon">📍</span>
                Zipcode/Keyword *
              </label>
              <input
                type="text"
                id="keyword"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="e.g., 33321"
                className="input-field"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="timePeriod">
                <span className="label-icon">📅</span>
                Sales Time Period *
              </label>
              <select
                id="timePeriod"
                value={timePeriod}
                onChange={(e) => {
                  const newTimePeriod = e.target.value;
                  setTimePeriod(newTimePeriod);
                  if (data && Array.isArray(data)) {
                    // Temporarily use new value for filtering
                    const now = new Date();
                    const monthsAgo = parseInt(newTimePeriod, 10);
                    const cutoffDate = new Date(now.getFullYear(), now.getMonth() - monthsAgo, now.getDate());
                    const filtered = data.filter((listing) => {
                      let soldDate = null;
                      if (listing.soldDate) soldDate = new Date(listing.soldDate);
                      else if (listing.saleDate) soldDate = new Date(listing.saleDate);
                      else if (listing.dateSold) soldDate = new Date(listing.dateSold);
                      else if (listing.closingDate) soldDate = new Date(listing.closingDate);
                      const isWithinTimePeriod = !soldDate || soldDate >= cutoffDate;
                      let listingProductType = listing.propertyType || listing.productType || listing.type || '';
                      const matchesProductType = 
                        productType === 'All' || 
                        listingProductType.toLowerCase().includes(productType.toLowerCase()) ||
                        (productType === 'Condo/Co-op' && (listingProductType.toLowerCase().includes('condo') || listingProductType.toLowerCase().includes('co-op'))) ||
                        (productType === 'Single Family Residential' && (listingProductType.toLowerCase().includes('single') || listingProductType.toLowerCase().includes('house'))) ||
                        (productType === 'Multi-Family' && (listingProductType.toLowerCase().includes('multi') || listingProductType.toLowerCase().includes('duplex') || listingProductType.toLowerCase().includes('triplex')));
                      return isWithinTimePeriod && matchesProductType;
                    });
                    setFilteredData(filtered);
                  }
                }}
                className="input-field"
              >
                <option value="12">Last 12 Months</option>
                <option value="6">Last 6 Months</option>
                <option value="3">Last 3 Months</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="productType">
                <span className="label-icon">🏘️</span>
                Product Type *
              </label>
              <select
                id="productType"
                value={productType}
                onChange={(e) => {
                  const newProductType = e.target.value;
                  setProductType(newProductType);
                  if (data && Array.isArray(data)) {
                    // Temporarily use new value for filtering
                    const now = new Date();
                    const monthsAgo = parseInt(timePeriod, 10);
                    const cutoffDate = new Date(now.getFullYear(), now.getMonth() - monthsAgo, now.getDate());
                    const filtered = data.filter((listing) => {
                      let soldDate = null;
                      if (listing.soldDate) soldDate = new Date(listing.soldDate);
                      else if (listing.saleDate) soldDate = new Date(listing.saleDate);
                      else if (listing.dateSold) soldDate = new Date(listing.dateSold);
                      else if (listing.closingDate) soldDate = new Date(listing.closingDate);
                      const isWithinTimePeriod = !soldDate || soldDate >= cutoffDate;
                      let listingProductType = listing.propertyType || listing.productType || listing.type || '';
                      const matchesProductType = 
                        newProductType === 'All' || 
                        listingProductType.toLowerCase().includes(newProductType.toLowerCase()) ||
                        (newProductType === 'Condo/Co-op' && (listingProductType.toLowerCase().includes('condo') || listingProductType.toLowerCase().includes('co-op'))) ||
                        (newProductType === 'Single Family Residential' && (listingProductType.toLowerCase().includes('single') || listingProductType.toLowerCase().includes('house'))) ||
                        (newProductType === 'Multi-Family' && (listingProductType.toLowerCase().includes('multi') || listingProductType.toLowerCase().includes('duplex') || listingProductType.toLowerCase().includes('triplex')));
                      return isWithinTimePeriod && matchesProductType;
                    });
                    setFilteredData(filtered);
                  }
                }}
                className="input-field"
              >
                {productTypes.map((pt) => (
                  <option key={pt} value={pt}>{pt}</option>
                ))}
              </select>
            </div>
          </div>


          <button 
            onClick={fetchListings} 
            disabled={loading}
            className="fetch-button"
          >
            {loading ? (
              <>
                <span className="spinner"></span>
                {loadingProgress || 'Fetching All Pages...'}
              </>
            ) : (
              <>
                <span>🔍</span>
                Fetch All Sales Data
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="error-message">
            <span className="error-icon">⚠️</span>
            {error}
          </div>
        )}

        {filteredData !== null && (
          <div className="results-section">
            <div className="results-header">
              <div>
                <h2>Filtered Results</h2>
                <p className="results-count">
                  {filteredData.length} {filteredData.length === 1 ? 'listing' : 'listings'} found
                  {data && Array.isArray(data) && data.length > filteredData.length 
                    ? ` (filtered from ${data.length} total)`
                    : ''}
                </p>
              </div>
              <button 
                onClick={exportToExcel} 
                className="export-button"
                disabled={filteredData.length === 0}
              >
                <span>📊</span>
                Export to Excel
              </button>
            </div>
            
            {filteredData.length > 0 ? (
              <div className="data-preview">
                <div className="preview-header">
                  <span>All Results ({filteredData.length} {filteredData.length === 1 ? 'record' : 'records'})</span>
                </div>
                <pre>{JSON.stringify(filteredData, null, 2)}</pre>
              </div>
            ) : (
              <div className="no-results">
                <span className="no-results-icon">📭</span>
                <p>No listings match your filters. Try adjusting the time period or product type.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;

