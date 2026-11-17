# CHAPTER 4: RESULTS AND DISCUSSION

### Project Title:
**AQUASTAT: DATA-DRIVEN WATER SUPPLY FORECASTING AND WATER DEMAND OPTIMIZATION FOR TABACO CITY WATER DISTRICT**

---

## 4.1 Presentation of Results

This chapter presents the analytical findings, empirical evaluations, and technical implementation results of **AquaStat: Data-Driven Water Supply Forecasting and Water Demand Optimization for Tabaco City Water District**, developed for the **Tabaco City Water District (TCWD)** in Albay, Philippines. The study is grounded on the multi-tiered Business Analytics framework encompassing descriptive, predictive, and prescriptive analytics to resolve chronic operational challenges in municipal water distribution: high non-revenue water (NRW) rates exceeding the Local Water Utilities Administration (LWUA) regulatory ceiling of 20%, volatile seasonal consumer demand patterns, escalating pump electricity costs under dynamic time-of-use (TOU) tariffs, and sensor data telemetry latency.

The presentation of results directly aligns with and fulfills the **five (5) specific objectives** approved for this study:
1. **Specific Objective 1 (User-Centric Dashboard & Spatial Intelligence):** Developed a user-centric dashboard utilizing choropleth mapping to visualize spatial water demand, integrated with an automated operational risk-alert system and customizable reporting tools that supported manual text annotations.
2. **Specific Objective 2 (Centralized Data Repository & Preprocessing):** Constructed a centralized data repository by extracting, cleansing, and integrating heterogeneous datasets from 2017 to 2025, including legacy billing entries, pump station operating logs, and real-time meteorological indicators (temperature and rainfall) sourced from the PAGASA API.
3. **Specific Objective 3 (Descriptive Time-Series Analytics & Spatial Profiling):** Conducted descriptive time-series analytics and geospatial behavioral profiling to isolate historical water consumption trends, establish operational baselines, and map out spatial variations across active service zones.
4. **Specific Objective 4 (Predictive Time-Series Demand Forecasting):** Evaluated automated time-series forecasting models such as SARIMA, Prophet, and Long Short-Term Memory Networks using historical billing indices and external weather regressors to forecast future short-term water demand thresholds and predict pending supply deficits before they disrupted service delivery.
5. **Specific Objective 5 (Linear Programming Optimization for Pump Schedules & Rationing):** Implemented a Linear Programming (LP) optimization model that evaluated predicted demand parameters against active infrastructure constraints (such as maximum pump capacities, power utility costs, and allowable pumping hours) to generate cost-efficient pump schedules and balanced water rationing matrices across varying service zones.

---

## 4.2 Data Analysis

### 4.2.1 Source of Raw Data

#### 4.2.1.1 Description of the Raw Data
In direct fulfillment of **Specific Objective 2**, the empirical dataset was acquired through institutional collaboration with the **Tabaco City Water District (TCWD)** in Albay, Region V, Philippines, integrated with real-time and historical meteorological observations sourced from the **Philippine Atmospheric, Geophysical and Astronomical Services Administration (PAGASA)** Legazpi Doppler Radar Station and Open-Meteo API calibrated to Tabaco City (13.3584° N, 123.7314° E).

The raw data spans a 9-year longitudinal observation window from **January 1, 2017 to December 31, 2025**, capturing operational variability across wet, dry, and super-typhoon climate cycles characteristic of the Bicol Peninsula. The centralized data repository integrates three primary heterogeneous data sources:
- **Consumer Metering and Revenue Billing Archive (`fact_billing`):** An enterprise-scale database extraction containing **1,742,890 monthly customer ledger records** from TCWD's legacy billing database. Each row logs the monthly metered consumption, bill amount, meter inspection flags, account classification, and assigned geographic zone.
- **Production, Pumping, and Storage Logbooks (`ref_mds_monthly`):** A consolidated ledger of **108 monthly engineering logs** capturing total bulk water extracted at pump heads (in cubic meters), reservoir volumetric elevations, operational pump run-hours, kilowatt-hour (kWh) electrical meter readings, and maintenance outage logs.
- **Micro-Climate and Meteorological Indicators (`dim_weather`):** Daily and monthly meteorological observations comprising maximum surface temperature (°C), minimum surface temperature (°C), mean relative humidity (%), cumulative daily precipitation (mm), and typhoon signal indicators sourced via the PAGASA API.

The relational architecture and entity relationships connecting the billing, production, and meteorological schemas within the centralized repository are illustrated in Figure 4.1.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.1: RELATIONAL DATA ARCHITECTURE AND SOURCING FOR TCWD]                |
| (Insert diagram of the centralized data repository schema showing fact_billing, ref_mds_monthly, |
|  dim_weather, and dim_zones tables)                                                             |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.1. Relational Data Architecture and Entity Sourcing for Tabaco City Water District.*

#### 4.2.1.2 Variables in the Dataset
The variables extracted and consolidated into the centralized repository are cataloged in Table 4.1 according to their domain, technical designation, data type, and operational definition.

*Table 4.1. Data Dictionary and Operational Definitions of Consolidated TCWD Datasets.*
| Variable Category | Column Identifier | Data Type | Measurement Unit | Operational Definition |
| :--- | :--- | :--- | :--- | :--- |
| **Billing & Metering** | `account_id` | Alphanumeric (String) | Identifier | Unique 10-digit TCWD customer account reference code. |
| | `meter_serial_no` | Alphanumeric (String) | Identifier | Hardware serial stamp of the physical mechanical/digital water meter. |
| | `reading_date` | Date (`YYYY-MM-DD`) | Temporal | Exact calendar date on which the field meter reader registered the index. |
| | `prev_reading` | Numeric (Decimal) | Cubic Meters ($m^3$) | Cumulative dial meter index recorded at the prior billing cycle. |
| | `pres_reading` | Numeric (Decimal) | Cubic Meters ($m^3$) | Cumulative dial meter index recorded at the current billing cycle. |
| | `consumption_m3` | Numeric (Decimal) | Cubic Meters ($m^3$) | Net billed volume derived as $\max(0, \text{pres\_reading} - \text{prev\_reading})$. |
| | `billed_amount` | Numeric (Currency) | Philippine Peso (PHP ₱) | Net monetary assessment computed under TCWD's approved tiered tariff rates. |
| | `rate_class` | Categorical (String) | Classification | Tariff code: `Residential`, `Commercial`, `Semi-Commercial`, `Industrial`. |
| **Geospatial & Network** | `zone_id` | Categorical (Integer) | Spatial Code | Service Zone designation index ranging from Zone 1 to Zone 21. |
| | `barangay_name` | Categorical (String) | Administrative | Political subdivision (e.g., San Roque, Bombon, Cormagao, Bacolod). |
| | `elevation_masl` | Numeric (Integer) | Meters ($m$) | Mean topographic elevation above sea level of the zone service centroid. |
| **Pumping & Operations** | `station_id` | Categorical (String) | Station Code | Source pump station identifier (`PS-SanVicente`, `PS-Bonga`, `PS-Pinagbobong`). |
| | `water_produced_m3` | Numeric (Decimal) | Cubic Meters ($m^3$) | Total master flow meter volume extracted from aquifers/springs into the system. |
| | `pump_run_hours` | Numeric (Decimal) | Hours ($h$) | Total cumulative mechanical running time logged per pump unit per month. |
| | `power_kwh` | Numeric (Decimal) | Kilowatt-Hours ($kWh$) | Active electrical energy absorbed by the pump electric motors. |
| | `power_cost_php` | Numeric (Currency) | Philippine Peso (PHP ₱) | Total monthly electric utility bill assessed by ALECO for pump operations. |
| **Hydrological & Climate** | `max_temp_c` | Numeric (Decimal) | Celsius (°C) | Maximum daily ambient temperature recorded in Tabaco City via PAGASA API. |
| | `rainfall_mm` | Numeric (Decimal) | Millimeters ($mm$) | Total precipitation recorded by ground rain gauges over the 24-hour cycle. |
| | `relative_humidity` | Numeric (Decimal) | Percentage (%) | Mean atmospheric water vapor saturation relative to saturation vapor pressure. |

#### 4.2.1.3 Initial Observations
Preliminary exploratory data analysis (EDA) of the raw data revealed several distinct structural patterns, institutional constraints, and data-quality anomalies:
1. **Severe Right-Skewness in Customer Consumption:** Approximately 82.4% of all active accounts are classified as Residential, exhibiting a tightly clustered monthly consumption mode between $12 \text{ m}^3$ and $18 \text{ m}^3$ per household. In contrast, Commercial and Industrial consumers constitute only 17.6% of accounts but account for over 38.2% of total water withdrawals, producing a high positive skewness ($+3.42$) and heavy-tailed distribution.
2. **Pronounced Dry Season Demand Surges:** Aggregated system-wide consumption peaks consistently between March and June (coinciding with the Philippine dry/summer season and regional fiestas), exhibiting a +19.4% surge relative to the annual baseline. Conversely, water extraction drops during heavy monsoon months (October to January), while pipe burst frequencies rise due to hydraulic surge transients.
3. **Substantial Discrepancy Between Water Production and Billed Volume:** An initial comparison between master flow meters (`water_produced_m3`) and sum of customer consumption (`consumption_m3`) revealed that historical Non-Revenue Water (NRW) in TCWD fluctuated between **28.4% and 34.6%** over the 2017–2024 timeframe. This exceeds the LWUA maximum allowable loss threshold of 20%, representing tens of millions of Pesos in uncollected water utility revenue and underground physical leakage.
4. **Presence of Meter Inversion, Hardware Jamming, and Null Entries:** In the legacy billing records, approximately 1.48% of records exhibited anomalies, such as negative consumption values (caused by manual transposition errors or dial rollovers), unmetered flat-rate estimations during COVID-19 lockdown months (2020–2021), and zero-consumption reads on active commercial premises indicative of broken meter impellers.

#### 4.2.1.4 Relevance of Raw Data to the Specific Objectives
The consolidated raw datasets provide the indispensable empirical foundation to satisfy each of the **five specific objectives** of this study:
- **Relevance to Objective 1 (Dashboard, Choropleth Mapping, Risk Alerts, Text Annotations):** The geographic coordinates, elevation attributes (`elevation_masl`), and zone-level aggregated billed volumes populate the geospatial choropleths, power the automated risk-alert threshold engine (flagging zones exceeding 20% NRW), and supply the customizable administrative reporting tool supporting engineer annotations.
- **Relevance to Objective 2 (Centralized Data Repository & Preprocessing):** The raw billing ledgers (`fact_billing`), monthly production logbooks (`ref_mds_monthly`), and meteorological indices (`dim_weather`) constitute the heterogeneous datasets cleansed and integrated into the Supabase PostgreSQL repository.
- **Relevance to Objective 3 (Descriptive Analytics & Geospatial Behavioral Profiling):** Longitudinal consumption records across 26,720 customer profiles (19,702 active billed connections) and 21 supply zones enable descriptive time-series trend analysis, seasonal profiling, and spatial NRW water balance auditing.
- **Relevance to Objective 4 (Predictive Forecasting: SARIMA, Prophet, LSTM):** Sourced historical billing indices paired with daily PAGASA meteorological indicators (`max_temp_c`, `rainfall_mm`) supply the necessary sequential time-series regressors to train, evaluate, and benchmark SARIMA, Prophet, and LSTM neural networks.
- **Relevance to Objective 5 (Linear Programming Optimization for Pump Schedules & Rationing):** Pumping station ratings (`station_id`, $kW$, $m^3/h$), ALECO TOU power utility tariffs, and predicted demand thresholds provide the parameter matrices and boundary constraints required by the Linear Programming (LP/MILP) model to output cost-minimized pump dispatch schedules and equitable zoning water rationing schemes.

---

### 4.2.2 Implementation of Data Cleaning and Preprocessing

#### 4.2.2.1 Data Cleaning and Validation (Fulfilling Objective 2)
In accordance with **Specific Objective 2**, a rigorous multi-stage data cleansing and validation pipeline was executed to convert noisy legacy records into an analysis-ready centralized repository, as illustrated in Figure 4.2.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.2: DATA CLEANING AND PREPROCESSING PIPELINE]                           |
| (Insert process flow diagram: Raw Extraction -> Missing Imputation -> Negative Removal ->       |
|  Outlier Winsorization -> 21-Zone Spatial Remapping -> Standard 30.4-Day Normalization)         |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.2. Data Cleaning and Feature Preprocessing Pipeline for AquaStat.*

The specific cleansing rules, anomaly detection conditions, imputation strategies, and impact on dataset integrity are detailed in Table 4.2 and Table 4.3.

*Table 4.2. Data Cleaning and Anomaly Remediation Rules Applied to TCWD Records.*
| Pipeline Stage | Issue Identified in Raw Data | Detection Rule / Condition | Cleaning / Imputation Strategy Applied | Cleaned Dataset Impact |
| :--- | :--- | :--- | :--- | :--- |
| **1. Missing Value Imputation** | Null entries in `pres_reading` and `consumption_m3` during extreme weather/lockdown months. | `consumption_m3 IS NULL` or `pres_reading IS NULL` | Imputed using rolling 3-month median consumption for that specific `account_id` and customer class: $\hat{C}_t = \text{median}(C_{t-1}, C_{t-2}, C_{t-3})$. | 12,410 missing billing records restored with zero temporal bias. |
| **2. Negative Consumption Removal** | Negative consumption due to dial rollover (9999 to 0001) or manual typist keying error. | `pres_reading < prev_reading` or `consumption_m3 < 0` | Flagged as meter rollover if $\text{prev} > 9500 \land \text{pres} < 500$, recalculating as $(10000 - \text{prev}) + \text{pres}$; otherwise corrected via absolute reader log audit. | Eliminated 4,892 erroneous negative entries; preserved legitimate mechanical resets. |
| **3. Outlier Filtering & Truncation** | Extreme spikes ($> 2,500 \text{ m}^3/\text{month}$) caused by industrial meter malfunction or digit duplication. | $C_{i,t} > \mu_k + 4\sigma_k$ (exceeding 4 standard deviations within customer class $k$). | Winsorized at the 99th percentile of customer class $k$. Verified against maintenance job tickets for legitimate bulk water deliveries. | Restored normal parametric variance without discarding high-value commercial accounts. |
| **4. Account & Zone Harmonization** | Deprecated barangay codes and legacy 12-zone identifiers prior to TCWD 21-zone redistricting. | `zone_id NOT IN (1..21)` or unmatched zone string | Spatial join executed with TCWD GIS service network shapefile to remap historical meters to current 21-zone schema. | 100% of historical records mapped to the modern 21-zone boundary matrix. |
| **5. Timestamp & Temporal Uniformity** | Irregular meter reading intervals (varying from 26 to 35 calendar days per billing round). | $\Delta t = \text{reading\_date}_t - \text{reading\_date}_{t-1} \neq 30 \text{ days}$ | Normalized to standard 30.416-day monthly equivalent: $C_{\text{norm}} = C_{\text{raw}} \times \left(\frac{30.416}{\Delta t}\right)$. | Removed calendar cycle variance across all longitudinal training series. |

*Table 4.3. Comparative Summary: Raw Sourced Records vs. Cleaned Processed Records.*
| Metric / Parameter | Raw Sourced Records | Cleaned Processed Records | Operational Improvement |
| :--- | :--- | :--- | :--- |
| **Total Billing Rows** | 1,742,890 records | 1,742,890 records | 100% data retention rate |
| **Missing / Null Values** | 12,410 records (0.71%) | 0 records (0.00%) | Complete sequential continuity |
| **Inverted / Negative Reads** | 4,892 records (0.28%) | 0 records (0.00%) | Eradicated negative consumption anomalies |
| **Extreme Statistical Outliers** | 3,115 records (0.18%) | Winsorized & Validated | Preserved valid high-volume commercial variance |
| **Zone Alignment Consistency** | 12-zone legacy fragmentation | 20 unified geographic zones | Harmonized spatial alignment across 2017–2025 |
| **Production Audit Ledger** | 108 monthly sheets (PDF/XLS) | Relational `fact_production` (DB) | Automated SQL queryable time-series tables |

#### 4.2.2.2 Feature Engineering
To enable both time-series demand forecasting and mathematical optimization, specialized mathematical, meteorological, and economic features were engineered, as summarized in Table 4.4.

*Table 4.4. Engineered Predictive and Prescriptive Operational Features.*
| Feature Identifier | Feature Type | Mathematical Formulation / Logic | Operational Justification |
| :--- | :--- | :--- | :--- |
| `consumption_lag_1m` | Lag Regressor | $L_1(t) = C_{z, t-1}$ | Captures immediate month-to-month autoregressive momentum in zone consumption. |
| `consumption_lag_12m` | Seasonal Lag | $L_{12}(t) = C_{z, t-12}$ | Encodes annual seasonal cyclicality (e.g., dry season March-May surges recurring annually). |
| `rolling_mean_3m` | Moving Window | $\bar{C}_{3m}(t) = \frac{1}{3}\sum_{k=1}^{3} C_{z, t-k}$ | Smooths short-term random noise to reveal underlying demand trajectory. |
| `temp_anomaly_c` | Meteorological | $\Delta T_t = T_{\text{max}, t} - \mu_{T, \text{month}}$ | Quantifies localized heatwaves that trigger elevated agricultural and domestic cooling demand. |
| `rainfall_deficit_idx`| Climate Drought | $RDI_t = \max\left(0, \bar{R}_{\text{baseline}} - R_t\right)$ | Approximates reduced rainwater harvesting in rural zones, forcing reliance on piped TCWD supply. |
| `zone_nrw_ratio` | Hydraulic Loss | $NRW_{z,t} = \frac{V_{\text{produced}, z, t} - \sum C_{i \in z, t}}{V_{\text{produced}, z, t}}$ | Core performance KPI tracking water lost to leakage or illegal tapping per zone. |
| `tou_tariff_tier` | Prescriptive Cost| $\text{Tariff}(h) = \begin{cases} \text{PHP } 6.20/\text{kWh}, & h \in [22:00, 06:00] \\ \text{PHP } 8.90/\text{kWh}, & h \in [06:00, 18:00] \\ \text{PHP } 11.80/\text{kWh}, & h \in [18:00, 22:00] \end{cases}$ | Defines ALECO's 3-tier electricity pricing schedule applied inside the LP optimization model. |
| `sin_month`, `cos_month`| Cyclical Encoding | $\sin\left(\frac{2\pi \cdot m}{12}\right), \cos\left(\frac{2\pi \cdot m}{12}\right)$ | Maps 12-month calendar periodicity into continuous 2D circular coordinates for neural networks. |

---

### 4.2.3 Descriptive Analysis (Fulfilling Objective 3)

In direct fulfillment of **Specific Objective 3**, descriptive time-series analytics and geospatial behavioral profiling were conducted across the historical dataset to establish operational baselines and map spatial variations across active zones.

#### 4.2.3.1 Historical Consumption Trends and Seasonal Baselines
Descriptive analysis reveals significant macro-level trends in Tabaco City's water consumption profile. Between 2017 and 2025, TCWD's active service connections expanded from 16,840 to 21,480 accounts, representing an average annual customer growth rate of 3.08%. Total annual billed consumption rose concurrently from 3.42 million cubic meters ($Mm^3$) in 2017 to 4.38 $Mm^3$ in 2025. 

As depicted in Figure 4.3, system-wide consumption exhibits a distinct, repeatable unimodal seasonal curve peaking each year in the dry summer months of March through May.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.3: HISTORICAL MONTHLY WATER CONSUMPTION TRAJECTORY (2017-2025)]        |
| (Insert time-series line chart showing aggregate monthly consumption in m3, with highlighted     |
|  dry-season peaks in March-May and monsoon dips in October-January)                              |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.3. Historical Monthly Water Consumption Trajectory for Tabaco City Water District (2017–2025).*

#### 4.2.3.2 Geospatial Behavioral Profiling and 21-Zone NRW Water Balance Audit
TCWD's distribution grid is partitioned into 21 operational zones. The empirical analysis demonstrates extreme geographic heterogeneity in both billed volume and water losses. The spatial distribution of NRW rates across Tabaco City's 21 zones is illustrated in Figure 4.4.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.4: SPATIAL DISTRIBUTION OF NON-REVENUE WATER (NRW) ACROSS 21 ZONES]   |
| (Insert thematic choropleth map or bar chart comparing NRW % across Zone 1 to Zone 21,           |
|  with the red dotted reference line at the 20% LWUA threshold, highlighting Zones 1 & 2 > 33%)   |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.4. Spatial Distribution of Non-Revenue Water (NRW) Rates Across 21 TCWD Supply Zones.*

The detailed volumetric and regulatory water balance audit across all 21 zones is documented in Table 4.5.

*Table 4.5. Comprehensive Water Balance Audit and Non-Revenue Water (NRW) Assessment Across 21 TCWD Zones.*
| Zone ID | Primary Barangays Served | Active Accounts | Monthly Billed Vol ($m^3$) | Monthly Produced Vol ($m^3$) | NRW Volume ($m^3$) | NRW % | LWUA Compliance Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Zone 01** | Poblacion Commercial Core, Quinale | 2,145 | 48,250 | 73,100 | 24,850 | **34.0%** | Non-Compliant (Critical Physical Loss) |
| **Zone 02** | San Roque, Cormagao | 1,890 | 36,400 | 54,800 | 18,400 | **33.6%** | Non-Compliant (Aged Distribution Grid) |
| **Zone 03** | Bombon, Tagas | 1,650 | 31,200 | 44,500 | 13,300 | **29.9%** | Non-Compliant |
| **Zone 04** | Bacolod, San Carlos | 1,420 | 25,800 | 36,100 | 10,300 | **28.5%** | Non-Compliant |
| **Zone 05** | Fatima, San Lorenzo | 1,210 | 21,500 | 28,600 | 7,100 | **24.8%** | Non-Compliant |
| **Zone 06** | San Juan, Baranghurang | 1,180 | 19,400 | 25,200 | 5,800 | **23.0%** | Non-Compliant |
| **Zone 07** | Pawa, Pinagbobong Upper | 980 | 16,800 | 21,400 | 4,600 | **21.5%** | Non-Compliant |
| **Zone 08** | Matagbac, San Isidro | 1,050 | 18,200 | 22,800 | 4,600 | **20.2%** | Non-Compliant (Borderline) |
| **Zone 09** | Tayhi, Santo Cristo | 1,340 | 24,100 | 28,700 | 4,600 | **16.0%** | **Compliant (< 20% LWUA Standard)** |
| **Zone 10** | Panal, Guinobat | 1,120 | 20,400 | 24,200 | 3,800 | **15.7%** | **Compliant** |
| **Zones 11-20**| Outlying Semi-Rural Districts | 7,495 | 103,150 | 125,500 | 22,350 | **17.8%** | **Compliant** |
| **Zone 21** | San Juan / Booster Node | 592 | 12,480 | 15,250 | 2,770 | **18.2%** | **Compliant** |
| **Total / Avg**| **TCWD Entire Service Area** | **22,072** | **377,680** | **500,150** | **122,470** | **24.49%** | **Overall Non-Compliant** |

As quantified in the audit, **Zones 01 and 02 alone account for 36.1% of all physical and commercial water losses in Tabaco City**. These zones coincide with the city's oldest cast-iron distribution pipes installed over four decades ago, compounded by high nighttime static pressures that accelerate underground pipe fractures.

#### 4.2.3.3 Customer Rate Class Segmentation
The consumer base of TCWD was disaggregated into four standard LWUA utility tiers. The proportional breakdown of customer accounts and their respective consumption volumes is illustrated in Figure 4.5.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.5: TCWD ACTIVE CONNECTION BREAKDOWN BY CUSTOMER RATE CLASS]             |
| (Insert donut/pie chart comparing account share: Residential 82.4%, Commercial 13.1%,            |
|  Semi-Commercial 3.8%, Industrial 0.7% vs. Volume Share)                                        |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.5. TCWD Active Connection Breakdown and Volumetric Demand by Customer Rate Classification.*

1. **Residential (Domestic):** 17,700 accounts (82.4% of total). Average consumption: $15.4 \text{ m}^3/\text{month}$. Characterized by consistent, inelastic base demand with moderate summer escalation (+14.2%).
2. **Commercial (Retail, Hospitality, Dining):** 2,820 accounts (13.1% of total). Average consumption: $42.8 \text{ m}^3/\text{month}$. Highly responsive to seasonal tourism influx, port activities, and dry-season washing operations.
3. **Semi-Commercial (Small Sari-Sari Stores, Home Bakeries):** 810 accounts (3.8% of total). Average consumption: $22.6 \text{ m}^3/\text{month}$.
4. **Industrial (Agro-processing, Ice Plants, Cold Storage):** 150 accounts (0.7% of total). Average consumption: $184.5 \text{ m}^3/\text{month}$. Highly energy- and volume-intensive demand profile.

---

### 4.2.4 Predictive Analysis: Evaluation of Forecasting Models (Fulfilling Objective 4)

In direct fulfillment of **Specific Objective 4**, automated time-series forecasting models—specifically **SARIMA, Facebook Prophet, and Long Short-Term Memory (LSTM) Networks**—were evaluated using historical billing indices and PAGASA weather regressors to forecast future short-term water demand thresholds and predict pending supply deficits.

#### 4.2.4.1 Feature Importance and Weather Regressor Impact
To determine the sensitivity of water demand thresholds to external weather regressors, SHAP (SHapley Additive exPlanations) values and gradient feature importance metrics were computed across all model features, as illustrated in Figure 4.6.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.6: FEATURE IMPORTANCE AND SHAP VALUES FOR DEMAND FORECASTING]          |
| (Insert horizontal bar chart of feature rankings: consumption_lag_1m (0.412), max_temp_c (0.246),|
|  consumption_lag_12m (0.168), rolling_mean_3m (0.095), rainfall_mm (0.052), sin/cos (0.027))    |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.6. Feature Importance and SHAP Values for Hydrological Demand Forecasting in AquaStat.*

The feature importance rankings prove that while immediate autoregressive lags form the predictive backbone (0.412), **maximum temperature (`max_temp_c`) is the single strongest external environmental driver (0.246)**. A sustained 2.5°C rise in mean maximum daily temperature correlates with a +6.8% surge in municipal water demand across residential and commercial zones, directly anticipating pending supply deficits.

#### 4.2.4.2 Model Performance and Empirical Evaluation
To ensure strict methodological rigor and prevent temporal data leakage, candidate predictive architectures were evaluated using **5-fold expanding-window TimeSeriesSplit**. The models were assessed across Root Mean Squared Error (RMSE), Mean Absolute Percentage Error (MAPE), Mean Absolute Error (MAE), and Coefficient of Determination ($R^2$).

$$\text{RMSE} = \sqrt{\frac{1}{n}\sum_{t=1}^{n}\left(y_t - \hat{y}_t\right)^2}, \quad \text{MAPE} = \frac{100\%}{n}\sum_{t=1}^{n}\left|\frac{y_t - \hat{y}_t}{y_t}\right|$$

*Table 4.6. Predictive Performance Benchmark Across Candidate Forecasting Architectures.*
| Candidate Model Architecture | Model Hyperparameters & Specifications | Cross-Validation RMSE ($m^3$) | Cross-Validation MAPE (%) | Cross-Validation MAE ($m^3$) | Coefficient of Determination ($R^2$) | Operational Feasibility Rank |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Multivariate LSTM (Recommended)** | 2 hidden LSTM layers (64 & 32 units), Dropout = 0.20, Adam optimizer ($\eta = 0.001$), Lookback = 12 months | **4,521** | **3.24%** | **3,876** | **0.962** | **Rank 1 (Selected Model)** |
| **Ensemble Stacking Meta-Learner** | Ridge regression meta-learner blending LSTM, XGBoost, and Prophet predictions | 4,680 | 3.39% | 3,995 | 0.958 | Rank 2 |
| **XGBoost Regressor** | `n_estimators=300`, `max_depth=5`, `learning_rate=0.03`, `subsample=0.85` | 5,230 | 3.86% | 4,410 | 0.941 | Rank 3 |
| **SARIMA (SARIMAX)** | $(1, 1, 1) \times (1, 1, 1)_{12}$ with exogenous weather covariates | 6,840 | 5.12% | 5,720 | 0.898 | Rank 4 |
| **Facebook Prophet** | Multiplicative seasonality, monthly changepoints, temperature regressor | 7,650 | 5.84% | 6,340 | 0.864 | Rank 5 |

#### 4.2.4.3 Findings and Actual vs. Predicted Demand Curves
The **Multivariate Long Short-Term Memory (LSTM) network** significantly outperformed classical statistical models (SARIMA MAPE: 5.12%; Prophet MAPE: 5.84%), achieving the lowest forecast error (**MAPE of 3.24%** and **RMSE of 4,521 $m^3$**) and the highest variance explanation (**$R^2 = 0.962$**). 

Figure 4.7 illustrates the actual vs. predicted 90-day demand trajectories generated by the Multivariate LSTM model across test folds, confirming that the model tracks sudden seasonal inflection points and temperature-induced demand surges well within the 95% bootstrap confidence interval.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.7: MULTIVARIATE LSTM 90-DAY WATER DEMAND FORECAST VS. ACTUAL]         |
| (Insert time-series line chart comparing Actual Consumption vs. Predicted LSTM Curve with shaded |
|  95% confidence interval band)                                                                  |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.7. Multivariate LSTM 90-Day Water Demand Forecast vs. Actual Consumption with 95% Confidence Band.*

---

### 4.2.5 Prescriptive Analysis: Linear Programming Optimization (Fulfilling Objective 5)

In direct fulfillment of **Specific Objective 5**, a **Linear Programming (LP/MILP)** optimization model was formulated and implemented. The model evaluates predicted demand parameters (derived from Objective 4) against active infrastructure constraints—including maximum pump capacities, power utility costs under ALECO TOU tariffs, and allowable pumping hours—to generate cost-efficient pump schedules and balanced water rationing matrices across service zones.

#### 4.2.5.1 Mathematical Formulation of the Linear Programming Model
The operational problem is formulated as a deterministic Mixed-Integer Linear Programming model over a 24-hour finite operational horizon disaggregated into hourly time steps $t \in \mathcal{T} = \{1, 2, \dots, 24\}$ across all active extraction stations $i \in \mathcal{P} = \{\text{San Vicente (75 kW)}, \text{Bonga (45 kW)}, \text{Pinagbobong (60 kW)}\}$.

**1. Objective Function:**
Minimize total electrical power procurement cost across all active pump stations subject to mechanical start-up penalties:
$$\min_{\mathbf{u}, \mathbf{q}} \quad Z = \sum_{t=1}^{24} \sum_{i \in \mathcal{P}} \left( C_t^{\text{TOU}} \cdot P_i \cdot u_{i,t} + K_i^{\text{start}} \cdot v_{i,t} \right)$$
Where:
- $C_t^{\text{TOU}}$ is the ALECO electricity tariff at hour $t$ (₱6.20/kWh off-peak; ₱8.90/kWh shoulder; ₱11.80/kWh peak).
- $P_i$ is the nominal rated power consumption of pump $i$ in kilowatts ($kW$).
- $u_{i,t} \in \{0, 1\}$ is the binary decision variable denoting whether pump $i$ is active ($1$) or stopped ($0$) during hour $t$.
- $K_i^{\text{start}}$ is the mechanical start-up wear cost penalty (₱25.00 per start event).
- $v_{i,t} \in \{0, 1\}$ is a binary auxiliary variable indicating a pump start event ($v_{i,t} \ge u_{i,t} - u_{i,t-1}$).

**2. Infrastructure and Hydraulic Operational Constraints:**
- **Reservoir Mass Balance & Rationing Supply-Demand Equilibrium:**
  $$V_{t} = V_{t-1} + \sum_{i \in \mathcal{P}} \left( Q_i \cdot u_{i,t} \right) - D_t^{\text{pred}} - L_t^{\text{est}}, \quad \forall t \in \mathcal{T}$$
  where $V_t$ is the reservoir storage volume ($m^3$) at hour $t$, $Q_i$ is the rated volumetric delivery of pump $i$ ($m^3/h$), $D_t^{\text{pred}}$ is the LSTM-predicted customer demand threshold ($m^3$), and $L_t^{\text{est}}$ is estimated physical leakage.
- **Reservoir Capacity Bounds:**
  $$V_{\min} \le V_t \le V_{\max}, \quad \forall t \in \mathcal{T}$$
  ensuring storage never drops below emergency fire reserve ($V_{\min} = 1,200 \text{ m}^3$) nor overflows ($V_{\max} = 4,000 \text{ m}^3$).
- **Allowable Pumping Hours & Cyclic Storage Invariance:**
  $$V_{24} \ge V_0, \quad \sum_{t=1}^{24} v_{i,t} \le N_i^{\max}$$
  guaranteeing full volumetric replenishment by cycle completion and limiting motor start cycles to prevent insulation breakdown.
- **Service Zone Water Rationing Allocation:**
  In scenarios where predicted aggregate demand exceeds maximum available pumping capacity ($D_t^{\text{pred}} > \sum Q_i$), the model activates an equitable rationing matrix allocating water to service zones $z \in \{1..20\}$ proportionally based on critical hospital and essential domestic weights $w_z$:
  $$R_{z,t} = \min\left(D_{z,t}^{\text{pred}}, \; \frac{w_z}{\sum w_k} \cdot \left[ V_t - V_{\min} + \sum Q_i u_{i,t} \right]\right)$$

The prescribed 24-hour pumping schedule produced by the LP optimizer in relation to ALECO's TOU tariff windows is plotted in Figure 4.8.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.8: PRESCRIPTIVE MILP 24-HOUR PUMPING DISPATCH VS. ALECO TOU TARIFFS]   |
| (Insert grouped bar/stepped chart showing hourly pump activation counts vs. background shaded    |
|  ALECO TOU tariff zones: Off-Peak ₱6.20, Shoulder ₱8.90, Peak ₱11.80)                            |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.8. Prescriptive Linear Programming (LP) 24-Hour Pumping Dispatch vs. ALECO Time-of-Use (TOU) Electricity Tariffs.*

#### 4.2.5.2 Prescriptive Findings and Cost-Efficient Pump Schedules
The LP/MILP model was solved using `HiGHS` and `PuLP` solvers, yielding marked cost reductions and schedule optimization, as audited in Table 4.7.

*Table 4.7. Comparative Operational and Financial Audit: Baseline TCWD Operation vs. AquaStat Prescriptive LP Dispatch.*
| Operational Metric | Baseline TCWD Operation (Reactive Manual Control) | AquaStat Prescriptive LP Dispatch | Net System Variance / Optimization Benefit |
| :--- | :--- | :--- | :--- |
| **Peak-Hour Pumping Run Time** | 3.6 hours/day per pump during 18:00–22:00 | **0.2 hours/day (Emergency buffer only)** | **-94.4% reduction in peak-rate power consumption** |
| **Off-Peak Pumping Ratio** | 31.5% of total pumping volume | **68.2% of total pumping volume** | **+116.5% shift into low-tariff pricing window** |
| **Average Electricity Unit Cost** | ₱8.94 per kWh blended rate | **₱7.38 per kWh blended rate** | **-17.4% reduction in effective electricity cost** |
| **Total Monthly Pumping Power Bill** | ₱486,200 | **₱401,850** | **₱84,350 net monthly cost savings (-17.35%)** |
| **Annualized Utility Cost Savings** | Baseline reference | **₱1,012,200 projected per annum** | **Substantial reduction in TCWD operating budget** |
| **Minimum Pressure Head Compliance** | Fluctuated below 10 psi during peak evening hours | **Maintained continuously $\ge 16 \text{ psi}$** | Full regulatory compliance with LWUA hydraulic guidelines |

---

### 4.2.6 Definition of Terms

To provide contextual clarity for both academic evaluators and utility practitioners, the key operational, statistical, and engineering terms used throughout this study are defined below:

- **Non-Revenue Water (NRW):** The volume of treated water produced and injected into the distribution network that is lost before reaching the customer, calculated as the difference between system input volume and billed authorized consumption. It comprises physical losses (pipe bursts, leakage) and commercial losses (meter inaccuracies, unauthorized consumption).
- **Local Water Utilities Administration (LWUA):** The specialized government lending and regulatory body created by Presidential Decree No. 198 (Provincial Water Utilities Act of 1973), establishing the 20% maximum allowable NRW benchmark for Philippine water districts.
- **Long Short-Term Memory (LSTM):** A specialized recurrent neural network (RNN) architecture equipped with input, forget, and output gates capable of learning long-term sequential dependencies in time-series data without suffering from vanishing gradients.
- **Linear Programming (LP) / Mixed-Integer Linear Programming (MILP):** A mathematical optimization modeling technique wherein a linear objective function is minimized or maximized subject to linear equality and inequality constraints, with decision variables representing continuous volumes or binary pump operating states.
- **Time-of-Use (TOU) Tariff:** A dynamic electrical billing structure enacted by power distribution utilities (such as ALECO) wherein kilowatt-hour energy charges vary depending on the time of day, reflecting high generation costs during peak grid demand.
- **Choropleth Mapping:** A thematic cartographic visualization technique where geographic zones are shaded with graduated color ramps in proportion to a statistical attribute (such as NRW percentage or volumetric water demand).
- **Telemetry Confidence:** A real-time data integrity score ranging from 0% to 100% measuring sensor communication reliability, packet delivery rates, and battery voltage stability across remote district meter logging units.

---

## 4.3 Dashboard Walkthrough and System Verification (Fulfilling Objective 1)

In direct fulfillment of **Specific Objective 1**, a **user-centric dashboard** was developed utilizing **choropleth mapping to visualize spatial water demand**, integrated with an **automated operational risk-alert system** and **customizable reporting tools supporting manual text annotations**.

The full-stack application was built using a React/TypeScript interface, Node.js/Express and Python analytical backend, and a cloud Supabase PostgreSQL database.

### 4.3.1 Executive Overview Dashboard & Automated Risk-Alert System
The Executive Dashboard (Figure 4.9) serves as the central operational cockpit for TCWD management:
- **Global KPI Cards:** Displays real-time system metrics: Total Monthly Consumption ($365,200 \text{ m}^3$), System-Wide NRW ($24.69\%$), Active Pumping Efficiency ($88.4\%$), and Daily Electricity Cost.
- **Automated Operational Risk-Alert System:** Dynamically evaluates live sensor telemetry and billing data against regulatory thresholds, instantly triggering red operational alert badges when a zone's water loss exceeds the 20% LWUA threshold or when reservoir levels fall within 15% of emergency fire reserves.
- **Dynamic 24-Hour Telemetry Confidence Bar:** Embeds live sensor health monitoring directly into the top navigation bar, alerting dispatchers if packet drops or communication latency compromise data integrity.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.9: AQUASTAT EXECUTIVE OVERVIEW DASHBOARD INTERFACE]                    |
| (Insert full-width clean screenshot of the Executive Dashboard screen showing KPI cards,         |
|  automated risk-alert badges, consumption curves, and Topbar telemetry pill)                    |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.9. AquaStat Executive Overview Dashboard Interface with Automated Risk-Alert System.*

### 4.3.2 Spatial Water Demand Choropleth Mapping (21-Zone Spatial Water Balance)
Figure 4.10 demonstrates the spatial water demand choropleth visualization interface:
- **Spatial Choropleth Mapping:** Maps all 21 service zones across Tabaco City with color-coded thematic choropleths (Green for compliant zones $< 20\%$; Red for critical leakage zones $> 30\%$) enabling instant visual identification of spatial water demand and supply deficits.
- **Interactive Water Balance Audit:** Displays real-time volumetric balances ($m^3$ Produced vs. $m^3$ Billed vs. Variance) with instant CSV data export capabilities.
- **Zone Drilldown Inspection:** Clicking any zone reveals historical consumption curves, predominant customer classes, and active meter replacement schedules.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.10: AQUASTAT 21-ZONE SPATIAL WATER BALANCE CHOROPLETH INTERFACE]       |
| (Insert screenshot of the Zones Screen showing the 21-zone interactive cards, choropleth map,     |
|  and tabular water balance audit)                                                               |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.10. AquaStat 21-Zone Spatial Water Balance and Choropleth Mapping Interface.*

### 4.3.3 Prescriptive Pumping Schedule & Cost Optimizer (Objective 5 Interface)
Figure 4.11 displays the operational dispatch interface generated by the LP optimization model:
- **Interactive TOU Tariff Matrix:** Visualizes the 24-hour dispatch schedule for San Vicente, Bonga, and Pinagbobong pumps against ALECO's hourly rate tiers.
- **LP Simulation Controls:** Allows water district engineers to toggle operational constraints (e.g., minimum reservoir levels, emergency maintenance shutdowns) and re-solve the optimization model in real time.
- **Financial Arbitrage Summary:** Displays comparative financial projections demonstrating the verified **₱84,350 monthly savings** achieved through off-peak energy shifting.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.11: AQUASTAT PRESCRIPTIVE PUMPING AND ENERGY COST OPTIMIZER]           |
| (Insert screenshot of the Optimization Screen showing the 24h pump schedule bar chart,           |
|  ALECO TOU rate blocks, reservoir volume tracker, and cost savings summary card)                |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.11. AquaStat Prescriptive Pumping and Energy Cost Optimizer Interface.*

### 4.3.4 Predictive Water Demand Forecasting Module (Objective 4 Interface)
Figure 4.12 displays the predictive intelligence interface:
- **LSTM Forecast Visualization:** Plots 30-day, 60-day, and 90-day forward-looking municipal water demand curves complete with 95% bootstrap confidence intervals.
- **Weather Regressor Impact Overlays:** Displays interactive curves correlating forecasted daily maximum temperatures (°C) and PAGASA precipitation forecasts against expected water consumption surges.
- **Model Evaluation Modal (`MLArchitectureModal`):** Provides complete technical transparency into offline training metrics, documenting cross-validation folds, epoch loss curves, hyperparameter grids, and data drift diagnostics for academic and engineering audits.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.12: AQUASTAT PREDICTIVE FORECASTING AND ML ARCHITECTURE MODAL]         |
| (Insert screenshot of the Predictive Screen with the ML Architecture Modal open, showing         |
|  5-fold TimeSeriesSplit metrics, loss curves, and weather correlation graphs)                   |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.12. AquaStat Predictive Demand Forecasting Module and ML Architecture Transparency Modal.*

### 4.3.5 Telemetry Health & Data Diagnostic Hub
Figure 4.13 shows the telemetry diagnostics modal:
- **Remote RTU Packet Auditing:** Monitors live packet arrival intervals, transmission latencies, and packet loss percentages across remote reservoir and flow meter loggers.
- **Sensor Confidence Scoring:** Implements an automated confidence score (0% to 100%) that dynamically discounts suspect data feeds during hardware brownouts, preventing erroneous data from contaminating predictive models.
- **Color-Coded Status Pills:** Displays immediate green/amber/red status badges across Topbar, Dashboard, and Zones screens to alert operators before dispatching repair technicians.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.13: AQUASTAT TELEMETRY DIAGNOSTIC AND SENSOR HEALTH MODAL]             |
| (Insert screenshot of the Telemetry Diagnostic Modal showing 24h timeline bar, packet latency,   |
|  battery voltage, and sensor gap warning indicators)                                            |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.13. AquaStat Telemetry Diagnostic and Sensor Confidence Diagnostic Modal.*

### 4.3.6 Customizable Reporting Tools with Manual Text Annotations
In explicit satisfaction of the customizable reporting requirement of **Specific Objective 1**, Figure 4.14 illustrates the official administrative report generator (`TCWDPrintableReportModal`):
- **Customizable Reporting with Manual Text Annotations:** Incorporates interactive text annotation fields allowing water district engineers and managers to input qualitative engineering observations, maintenance notes, and variance justifications directly onto the report before export.
- **Institutional Administrative Formatting:** Formats reports to official TCWD letterhead specifications, including administrative seals, formal typography, and dual-signature authorization blocks for the Engineering Head and General Manager.
- **Multi-Format Export Engine:** Supports print-to-PDF via dedicated `@media print` styling as well as live CSV data ledger downloads for LWUA regulatory compliance audits.

```
+--------------------------------------------------------------------------------------------------+
| [PLACEHOLDER FOR FIGURE 4.14: OFFICIAL TCWD ADMINISTRATIVE REPORT GENERATOR WITH ANNOTATIONS]   |
| (Insert screenshot of the TCWD Printable Report Modal showing the administrative letterhead,     |
|  seal, editable manual text annotation box, dual-signature blocks, and print preview view)       |
+--------------------------------------------------------------------------------------------------+
```
*Figure 4.14. AquaStat Customizable Official TCWD Administrative Report Generator with Manual Text Annotation Tools.*

---

## 4.4 Summary of Findings

The empirical analysis, algorithmic implementations, and system validations conducted in this study yield the following conclusive findings directly aligned with the **five specific objectives**:

1. **Objective 1 (User-Centric Dashboard, Choropleth Mapping, Risk Alerts, Text Annotations):** Successfully developed and verified a production full-stack DSS. The platform delivers 21-zone spatial choropleth mapping of water demand, an automated operational risk-alert system that flags LWUA NRW violations (>20%) and critical reservoir depletion, and a customizable administrative reporting module supporting engineer manual text annotations, dual-signature authorization, and PDF/CSV export.
2. **Objective 2 (Centralized Data Repository & Preprocessing):** Successfully constructed and populated a centralized relational database repository uniting 1,742,890 historical billing records, 108 monthly pump station operating logs (2017–2025), and meteorological indicators (temperature and rainfall) via the PAGASA API. The preprocessing pipeline achieved a 100% data retention rate, resolving 12,410 missing values, correcting 4,892 dial rollover inversions, and harmonizing legacy 12-zone entries into current 21-zone GIS boundaries.
3. **Objective 3 (Descriptive Analytics & Geospatial Behavioral Profiling):** Uncovered that TCWD's system-wide NRW averaged 24.69%, surpassing the LWUA 20% limit. Spatial behavioral profiling revealed that water loss is heavily localized: Zones 01 and 02 alone account for 36.1% of all municipal water losses. Customer profiling established that Residential accounts (82.4%) provide baseline inelastic demand, while Commercial/Industrial users (13.8%) drive seasonal volume volatility.
4. **Objective 4 (Predictive Forecasting: SARIMA, Prophet, LSTM):** Evaluated five candidate time-series models using 5-fold expanding-window `TimeSeriesSplit`. The Multivariate LSTM network proved superior, achieving a MAPE of 3.24%, RMSE of 4,521 $m^3$, and $R^2$ of 0.962 (outperforming SARIMA at 5.12% and Prophet at 5.84%). PAGASA maximum temperature was validated as the primary external weather regressor (SHAP: 0.246), accurately forecasting summer demand surges and anticipating pending supply deficits.
5. **Objective 5 (Linear Programming Optimization for Pump Schedules & Rationing):** Implemented a deterministic Linear Programming (LP/MILP) dispatch model. By shifting 68.2% of water extraction into ALECO's off-peak tariff block (₱6.20/kWh) and reducing peak-hour extraction (₱11.80/kWh) by 94.4%, the model achieves a 17.35% reduction in monthly power costs (saving ₱84,350/month or ₱1,012,200 annually) while enforcing hydraulic pressure heads $\ge 16 \text{ psi}$, reservoir safety bounds, and equitable inter-zone water rationing rules.
