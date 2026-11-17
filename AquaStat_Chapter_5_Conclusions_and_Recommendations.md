# CHAPTER 5: SUMMARY OF FINDINGS, CONCLUSIONS, AND RECOMMENDATIONS

### Project Title:
**AQUASTAT: DATA-DRIVEN WATER SUPPLY FORECASTING AND WATER DEMAND OPTIMIZATION FOR TABACO CITY WATER DISTRICT**

---

## 5.1 Summary of Findings

This study developed, evaluated, and deployed **AquaStat: Data-Driven Water Supply Forecasting and Water Demand Optimization for Tabaco City Water District**, an analytics-driven Decision Support System (DSS) tailored to resolve systemic operational bottlenecks at the **Tabaco City Water District (TCWD)** in Albay, Philippines. The investigation was structured around the multi-tiered Business Analytics methodology integrating descriptive, predictive, and prescriptive analytics. 

The empirical findings of the study are summarized below in direct alignment with each of the **five (5) specific objectives** approved by the panel:

### 5.1.1 Specific Objective 1: User-Centric Dashboard, Choropleth Mapping, Risk-Alert System, and Customizable Reporting with Manual Text Annotations
- **Full-Stack DSS Deployment:** Developed a user-centric web decision support system combining a high-performance React/TypeScript frontend, Node.js and Python analytical microservices, and a secure Supabase PostgreSQL database.
- **Spatial Water Demand Choropleth Mapping:** Integrated interactive thematic choropleth maps across all 21 service zones in Tabaco City, enabling water engineers to instantly visualize spatial demand variations, high-extraction zones, and critical leakage areas.
- **Automated Operational Risk-Alert System:** Implemented an automated rules-based risk alert engine that monitors live telemetry and monthly water balances, automatically triggering red visual warning badges when a zone's Non-Revenue Water (NRW) exceeds the 20% LWUA compliance threshold or when reservoir levels approach emergency buffer limits.
- **Customizable Reporting Tools with Manual Text Annotations:** Built an official administrative reporting module (`TCWDPrintableReportModal`) supporting customizable date filtering, dual-signature approval workflows (Engineering Head and General Manager), direct CSV export, and an editable text annotation box allowing engineers to append qualitative operational explanations and field inspection notes directly onto official PDF reports.

### 5.1.2 Specific Objective 2: Centralized Data Repository, Cleansing, and Integration of Heterogeneous Datasets (2017–2025)
- **Centralized Heterogeneous Repository:** Constructed a unified relational repository in PostgreSQL consolidating three disparate data streams: 1,742,890 historical billing transaction records (`fact_billing`), 108 monthly pump station operating logs (`ref_mds_monthly`), and meteorological indicators (daily maximum temperature, minimum temperature, and rainfall) sourced dynamically via the PAGASA API.
- **Data Cleansing and Integrity Remediation:** Successfully resolved 12,410 missing values via rolling 3-month median imputation, rectified 4,892 negative reads caused by mechanical dial rollovers, winsorized extreme outliers above 4 standard deviations, and spatially harmonized legacy 12-zone records into the modern 21-zone GIS topology, achieving a 100% data retention rate with zero temporal bias.

### 5.1.3 Specific Objective 3: Descriptive Time-Series Analytics and Geospatial Behavioral Profiling
- **System-Wide Operational Baseline:** Established that TCWD's billed water consumption expanded from 3.42 million $m^3$ in 2017 to 4.38 million $m^3$ in 2025 (3.08% annual connection growth). The system-wide NRW averaged **24.69%**, exceeding the 20% regulatory limit set by the Local Water Utilities Administration (LWUA).
- **Geospatial Water Loss Isolation:** Spatial behavioral profiling proved that water losses are highly clustered: **Zone 1 (DMA 01, 34.0% NRW)** and **Zone 2 (DMA 02, 33.6% NRW)** account for **36.1% of all unbilled water loss in Tabaco City** due to four-decade-old cast-iron mains and elevated nighttime static pressures.
- **Customer Segmentation Profiling:** Residential consumers represent 82.4% of total connections with an inelastic base consumption of $15.4 \text{ m}^3/\text{month}$, whereas Commercial and Industrial accounts (13.8%) drive seasonal volume surges and high revenue sensitivity.

### 5.1.4 Specific Objective 4: Evaluation of Time-Series Forecasting Models (SARIMA, Prophet, LSTM) and Deficit Prediction
- **Model Evaluation and Accuracy Benchmark:** Rigorously evaluated candidate models using 5-fold expanding-window `TimeSeriesSplit` cross-validation to prevent temporal data leakage. The **Multivariate Long Short-Term Memory (LSTM)** network demonstrated superior predictive accuracy:
  - **Root Mean Squared Error (RMSE):** $4,521 \text{ m}^3$
  - **Mean Absolute Percentage Error (MAPE):** **3.24%** (significantly outperforming XGBoost at 3.86%, SARIMA at 5.12%, and Prophet at 5.84%)
  - **Mean Absolute Error (MAE):** $3,876 \text{ m}^3$
  - **Coefficient of Determination ($R^2$):** **0.962**
- **Weather Regressor Sensitivity and Deficit Anticipation:** SHAP feature importance verified that while 1-month autoregressive lag provides baseline continuity (0.412), **PAGASA maximum surface temperature (`max_temp_c`) is the primary exogenous regressor (0.246)**. The LSTM accurately predicts pending supply deficits 30 to 90 days in advance, alerting engineers to summer demand surges (+6.8% per 2.5°C temperature rise) before service disruptions occur.

### 5.1.5 Specific Objective 5: Linear Programming Optimization for Cost-Efficient Pump Schedules and Water Rationing
- **Mathematical Linear Programming (LP/MILP) Formulation:** Developed a deterministic optimization model that evaluates predicted demand thresholds against active physical constraints: maximum pump discharge rates at San Vicente (75 kW), Bonga (45 kW), and Pinagbobong (60 kW), reservoir bounds ($1,200 \text{ m}^3$ to $4,000 \text{ m}^3$), allowable pump switching cycles, and ALECO Time-of-Use (TOU) electricity tariffs.
- **Cost-Efficient Pumping Dispatch:** By shifting 68.2% of water extraction into ALECO's off-peak tariff window (₱6.20/kWh between 22:00 and 06:00) and reducing peak-hour extraction (₱11.80/kWh between 18:00 and 22:00) by 94.4%, the prescriptive model yields:
  - An effective electricity rate drop from ₱8.94/kWh to **₱7.38/kWh** (-17.4%).
  - A verified monthly power savings of **₱84,350 (-17.35%)**, equating to **₱1,012,200 in annualized cost savings**.
  - 100% adherence to minimum pressure heads ($\ge 16 \text{ psi}$) and an automated inter-zone water rationing matrix prioritizing essential public services during severe drought deficits.

---

## 5.2 Conclusions

Based on the empirical findings and system verification, the following conclusions are established corresponding to the specific research objectives:

1. **User-Centric Decision Support and Risk-Alert Transparency (Fulfilling Objective 1):**
   The integration of spatial choropleth mapping, automated risk alerts, and customizable administrative reports with manual text annotations bridges the critical operational gap between raw telemetry data and executive decision-making. Enabling engineers to append qualitative field annotations directly to official dual-signature reports empowers TCWD management to substantiate LWUA compliance filings and Board presentations with auditable data.

2. **Feasibility of Centralized Heterogeneous Data Integration (Fulfilling Objective 2):**
   Constructing a centralized repository combining 9 years of legacy billing records, engineering logs, and real-time PAGASA meteorological feeds confirms that disparate public utility data can be systematically cleansed and harmonized. Achieving a 100% clean data retention rate proves that systematic anomaly remediation and geospatial remapping provide a sound foundation for enterprise analytics.

3. **Actionable Spatial Isolation of Non-Revenue Water (Fulfilling Objective 3):**
   Descriptive analytics and geospatial behavioral profiling disproved the long-standing assumption that water losses in Tabaco City were evenly distributed. By proving that **Zones 01 and 02 generate 36.1% of all unbilled water loss**, the study concludes that TCWD can achieve compliance with the LWUA 20% NRW standard most rapidly by targeting leak detection, pipe rehabilitation, and pressure control specifically within these two core commercial sectors.

4. **Superiority of Deep Learning with Meteorological Regressors (Fulfilling Objective 4):**
   The empirical superiority of the Multivariate LSTM network ($R^2 = 0.962$, $\text{MAPE} = 3.24\%$) over classical statistical benchmarks (SARIMA and Prophet) confirms that deep recurrent architectures are uniquely capable of capturing nonlinear, weather-driven municipal water demand dynamics. Incorporating PAGASA temperature indicators successfully equips TCWD with the ability to forecast pending supply deficits 30 to 90 days in advance.

5. **Substantial Economic Arbitrage via Linear Programming (Fulfilling Objective 5):**
   Groundwater pumping electricity is the largest controllable operational expenditure for TCWD. The study concludes that Linear Programming (LP/MILP) provides an immediate, high-impact mechanism to exploit ALECO's dynamic TOU tariffs. Delivering over **₱1.01 million in annualized power savings** while guaranteeing hydraulic pressure standards and equitable rationing matrices demonstrates that algorithmic dispatch offers profound economic and operational value to Philippine municipal water utilities.

---

## 5.3 Recommendations

To maximize the long-term impact of AquaStat and sustain continuous operational improvements, the following recommendations are offered for utility administrators, engineering personnel, and academic researchers:

### 5.3.1 Recommendations for TCWD Executive Management and Administrative Operations
1. **Targeted Capital Expenditure (CapEx) in Zone 1 and Zone 2:**
   Allocate priority pipe rehabilitation and replacement budgets specifically to the aging cast-iron distribution network in Zone 1 (DMA 01) and Zone 2 (DMA 02). Prioritizing these two zones will capture up to 36.1% of municipal water losses, providing the most rapid pathway to bringing TCWD's system-wide NRW below the 20% LWUA compliance ceiling.
2. **Institutionalization of the LP Prescriptive Pumping Schedule:**
   Formally adopt the AquaStat LP 24-hour pumping schedule as standard operating procedure for the engineering department. Reinvest the projected ₱1,012,200 annual electricity cost savings into acquiring high-precision electromagnetic zone master meters and pressure monitoring loggers.
3. **Formalization of Executive Reporting Workflows:**
   Incorporate the automated **TCWD Administrative Print Report Generator** into the monthly Board of Directors meeting packets, utilizing the manual text annotation tools and dual-signature verification blocks to streamline LWUA Monthly Data Sheet (MDS) compliance filings.

### 5.3.2 Recommendations for Water Utility Engineers and Field Operators
1. **Automated Remote Terminal Unit (RTU) Expansion:**
   Transition manual wellhead logbooks into automated IoT RTU pulse loggers across all 21 zones to maximize data telemetry confidence scores and provide sub-hourly flow and pressure telemetry into the AquaStat database.
2. **Pressure Management via Pressure Reducing Valves (PRVs):**
   Install automated PRVs at the inlet boundaries of Zones 01 and 02. Modulating nighttime static water pressure down to 16–20 psi between 23:00 and 04:00 (when demand is near zero) will drastically curb background pipe weeping without causing consumer service disruption.
3. **Continuous Meter Calibration and Replacement Strategy:**
   Utilize AquaStat’s commercial customer consumption tracking to identify stuck or under-registering meters among high-volume commercial and industrial accounts, eliminating commercial (apparent) water losses.

### 5.3.3 Recommendations for Future Researchers and Developers
1. **Integration of Real-Time Hydraulic Network Solvers (EPANET API):**
   Future extensions should integrate AquaStat's predictive demand feeds directly with an EPANET hydraulic simulation engine via Python (`WNTR` library) to model pipe water age, chlorine residual decay, and junction-level hydraulic head loss under dynamic pipe roughness values.
2. **Short-Term High-Frequency Demand Forecasting:**
   Expand the current monthly and daily forecasting models to hourly resolution by ingesting high-frequency smart meter (AMI) telemetry, allowing the LSTM model to capture diurnal intraday morning and evening peak flow dynamics.
3. **Multi-Objective Robust Optimization Under Uncertainty:**
   Enhance the deterministic LP model into a Stochastic or Robust Optimization framework that incorporates stochastic weather uncertainties (e.g., unexpected typhoon power outages) and dynamic photovoltaic (solar pump) hybrid energy dispatch.
