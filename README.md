# ⚗️ BIODIESEL ENGINEERING SUITE
### Integrated Process Development, Simulation & Digital Quality Analysis

<p align="center">
  <b>FROM WASTE COOKING OIL TO ENGINEERED SUSTAINABLE FUEL</b>
</p>

<p align="center">
  An advanced Chemical Engineering platform integrating experimental process analysis, computational modelling, industrial process visualization, biodiesel quality assessment, and digital engineering.
</p>

---
## PROJECT DIAGRAM
[![Architecture diagram](https://gitdiagram.com/diagram-badge.svg)](https://gitdiagram.com/astitwasi-11/biodiesel-process-simulator?utm_source=readme&utm_medium=badge)

## ◈ PROJECT OVERVIEW

**Biodiesel Engineering Suite** is an integrated Chemical Engineering and scientific computing platform designed to transform experimental biodiesel production data into meaningful engineering intelligence.

The platform establishes a digital environment where laboratory-scale biodiesel production can be evaluated through analytical calculations, process engineering principles, material balance, thermodynamic analysis, quality assessment, and sustainability indicators.

Built around the transesterification of waste cooking oil, the application connects experimental observations with computational engineering and industrial process visualization.

Rather than functioning as a conventional biodiesel yield calculator, the platform provides a unified framework for understanding, evaluating, and optimizing the engineering aspects of biodiesel production.

### Core Engineering Domains

- Experimental Data Acquisition & Analysis
- Transesterification Reaction Engineering
- Chemical Stoichiometry & Material Balance
- Biodiesel Quality Assessment
- Reactor Engineering & Process Simulation
- Thermodynamic & Energy Analysis
- Separation and Purification Engineering
- ESG & Environmental Performance
- MATLAB-Based Computational Analysis
- Industrial Process Visualization
- Digital Twin Framework
- Process Safety & HAZOP Assessment

---

# ◈ SYSTEM ARCHITECTURE

The platform follows a modular engineering architecture in which experimental data feeds a centralized analytical engine, connecting individual engineering modules to a unified visualization and reporting environment.

```mermaid
flowchart TB
    A["EXPERIMENTAL DATA ACQUISITION"]
    
    A --> B["Feedstock Characterization"]
    A --> C["Reagent Quantification"]
    A --> D["Final Product Measurements"]

    B --> E["CENTRAL ENGINEERING ENGINE"]
    C --> E
    D --> E

    E --> F["Stoichiometric Analysis"]
    E --> G["Material Balance"]
    E --> H["Production Performance"]
    E --> I["Density Analysis"]

    F --> J["PROCESS ENGINEERING LAYER"]
    G --> J
    H --> J
    I --> J

    J --> K["Reactor Engineering"]
    J --> L["Separation Engineering"]
    J --> M["Thermodynamic Analysis"]
    J --> N["Process Optimization"]

    K --> O["DIGITAL ANALYTICS PLATFORM"]
    L --> O
    M --> O
    N --> O

    O --> P["Engineering Visualization"]
    O --> Q["ESG Assessment"]
    O --> R["MATLAB Code Generation"]
    O --> S["Digital Twin"]
    O --> T["Technical Reports"]

    P --> U["UNIFIED ENGINEERING DASHBOARD"]
    Q --> U
    R --> U
    S --> U
    T --> U
```

---

# ◈ EXPERIMENTAL DATA ENGINE

The analytical workflow begins with experimentally obtained laboratory measurements.

### Input Parameters

| Category | Experimental Parameters |
|---|---|
| Feedstock | Waste cooking oil quantity |
| Feedstock properties | Oil density |
| Reagents | Chemical identity and quantity |
| Reagent properties | Density and molecular weight |
| Final product | Biodiesel volume |
| Product properties | Biodiesel density |

The application supports dynamic reagent management, unit conversion, experimental batch identification, and structured data entry.

### Analytical Workflow

1. Enter initial feedstock quantity.
2. Introduce individual reagents and their quantities.
3. Enter the final biodiesel production quantity.
4. Execute the centralized calculation engine.
5. Generate analytical results.
6. Visualize production performance.
7. Generate MATLAB scripts and technical reports.

---

# ◈ CHEMICAL ENGINEERING CALCULATION FRAMEWORK

The platform incorporates fundamental and advanced Chemical Engineering calculations.

### 01. Feedstock Analysis

Initial oil mass:

\[
m_{oil}=\rho_{oil}\times V_{oil}
\]

Total reagent mass:

\[
m_{reagents}=\sum_{i=1}^{n}m_i
\]

Total initial material:

\[
m_{total}=m_{oil}+m_{reagents}
\]

### 02. Biodiesel Production Analysis

Final biodiesel mass:

\[
m_{BD}=\rho_{BD}\times V_{BD}
\]

Apparent volumetric recovery:

\[
R_v=\frac{V_{BD}}{V_{oil}}\times100
\]

Apparent mass recovery:

\[
R_m=\frac{m_{BD}}{m_{oil}}\times100
\]

These recovery indicators must not be interpreted as actual chemical conversion or ester yield.

### 03. Transesterification Reaction

The principal reaction involves the conversion of triglycerides into fatty acid methyl esters and glycerol.

\[
TG+3CH_3OH\rightleftharpoons3FAME+Glycerol
\]

The engineering framework includes:

- Reactant stoichiometry.
- Limiting reactant analysis.
- Methanol requirement.
- Catalyst loading.
- Theoretical product estimation.
- Glycerol formation estimation.

Actual theoretical calculations depend on the available feedstock composition and reaction assumptions.

### 04. Material Balance

\[
\text{Input Mass}=\text{Output Mass}+\text{Accumulation}
\]

The application evaluates material balance closure, product recovery, and unaccounted material.

Unknown output streams must remain explicitly identified rather than being assumed to have known compositions.

---

# ◈ INDUSTRIAL PROCESS FLOW ARCHITECTURE

The software represents the biodiesel production pathway through an interactive industrial process flowsheet.

```mermaid
flowchart LR
    A["Waste Cooking Oil"] --> B["Feed Storage"]
    B --> C["Filtration"]
    C --> D["Pretreatment"]
    D --> E["Heating"]

    F["Methanol Storage"] --> G["Catalyst Preparation"]
    G --> H["Transesterification Reactor"]
    E --> H

    H --> I["Settling & Separation"]
    I --> J["Glycerol Separation"]
    I --> K["Biodiesel Phase"]

    J --> L["Byproduct Recovery"]
    K --> M["Methanol Recovery"]
    M --> N["Washing & Purification"]
    N --> O["Drying"]
    O --> P["Final Biodiesel Storage"]
```

### Process Equipment

- Feedstock storage tanks
- Filtration systems
- Feed pumps
- Heat exchangers
- Catalyst preparation vessels
- Continuous stirred tank reactors
- Settling vessels
- Liquid-liquid separation systems
- Methanol recovery units
- Washing equipment
- Drying systems
- Final product storage tanks

The process visualization provides equipment identification, stream information, operating descriptions, and interactive process-stage inspection.

---

# ◈ ADVANCED ENGINEERING MODULES

| Module | Engineering Capabilities |
|---|---|
| Reaction Engineering | Transesterification, stoichiometry, reaction modelling |
| Reactor Engineering | CSTR material balance, residence time, reactor sizing |
| Thermodynamics | Heat duty, energy balance, thermal analysis |
| Separation Engineering | Phase separation, extraction, solvent recovery |
| Process Optimization | Sensitivity analysis and numerical optimization |
| Material Balance | Input-output analysis and mass closure |
| Process Safety | HAZOP framework and risk assessment |
| Digital Twin | Experimental versus model-predicted performance |

These modules distinguish experimentally measured values from theoretical calculations and simulation outputs.

---

# ◈ BIODIESEL QUALITY INTELLIGENCE

The quality assessment environment provides a structured framework for evaluating biodiesel properties against applicable fuel specifications.

### Quality Parameters

- Density
- Kinematic viscosity
- Flash point
- Acid value
- Water content
- Methanol content
- Free glycerol
- Total glycerol
- Ester content
- Oxidation stability
- Cloud point
- Pour point

### Reference Standards

- ASTM D6751
- EN 14214

Each quality parameter can be assessed using laboratory measurements and applicable reference limits.

**Compliance classification:**

- PASS
- FAIL
- LABORATORY TEST REQUIRED
- INSUFFICIENT DATA

The system does not assume that unmeasured fuel properties satisfy regulatory specifications.

---

# ◈ COMPUTATIONAL ENGINEERING & MATLAB INTEGRATION

One of the platform's central capabilities is its automated MATLAB code generation framework.

Experimental data can be transformed into structured MATLAB scripts for independent numerical analysis and engineering visualization.

### Generated MATLAB Workflow

```mermaid
flowchart TD
    A["Experimental Dataset"] --> B["Input Parameter Extraction"]
    B --> C["Unit Conversion"]
    C --> D["Engineering Equations"]
    D --> E["Numerical Computation"]
    E --> F["Material Balance"]
    E --> G["Production Analysis"]
    E --> H["Density Analysis"]
    F --> I["MATLAB Visualization"]
    G --> I
    H --> I
    I --> J["MATLAB Script Export"]
```

### Example MATLAB Calculation

```matlab
%% BIODIESEL ENGINEERING ANALYSIS
% Experimental Data

V_oil = 350;       % Oil volume (mL)
rho_oil = 0.92;    % Representative oil density (g/mL)

V_methanol = 70;   % Methanol volume (mL)
m_NaOH = 3.5;     % Catalyst mass (g)

V_biodiesel = 300; % Product volume (mL)

%% Feedstock Analysis

m_oil = V_oil * rho_oil;

%% Production Recovery

volumetric_recovery = ...
    (V_biodiesel / V_oil) * 100;

%% Results

fprintf('Initial Oil Mass: %.2f g\n', m_oil);

fprintf('Volumetric Recovery: %.2f %%\n', ...
    volumetric_recovery);

%% Production Visualization

figure;

bar([V_oil, V_biodiesel]);

set(gca, 'XTickLabel', ...
    {'Initial Oil', 'Final Biodiesel'});

ylabel('Volume (mL)');
title('Biodiesel Production Analysis');

grid on;
```

*The density above is an illustrative assumption for demonstrating the script, not a measured value.*

The integrated generator is designed to produce data-specific MATLAB files containing engineering calculations, numerical summaries, and separate analytical figures.

---

# ◈ ESG & SUSTAINABILITY INTELLIGENCE

The platform introduces environmental, social, and governance indicators into biodiesel process analysis.

### Environmental Performance
- Waste cooking oil utilization.
- Waste diversion.
- Resource utilization.
- Estimated greenhouse gas emissions.
- Potential emissions avoided.
- Energy and water consumption.

### Social Performance
- Waste-to-value contribution.
- Circular economy opportunities.
- Potential local waste collection impact.

### Governance Performance
- Experimental traceability.
- Quality documentation.
- Calculation transparency.
- Batch-level reporting.
- Engineering audit records.

Environmental estimates are based on configurable assumptions and system boundaries. Verified lifecycle benefits require appropriate lifecycle assessment.

---

# ◈ DIGITAL PROCESS MONITORING

The digital twin framework connects laboratory observations with simplified engineering process models.

**Experimental Data → Analytical Engine → Process Model → Visualization → Performance Evaluation**

The platform aims to provide:

- Actual versus predicted performance.
- Process parameter monitoring.
- Production efficiency evaluation.
- Model sensitivity analysis.
- Material flow visualization.
- Experimental batch comparison.

This creates a foundation for future integration with laboratory instruments and industrial process monitoring systems.

---

# ◈ DATA VISUALIZATION ENVIRONMENT

The analytical dashboard provides interactive scientific visualization.

### Visualization Categories

| Visualization | Engineering Application |
|---|---|
| Line Graphs | Parameter trends |
| Bar Charts | Production comparison |
| Pie Charts | Material distribution |
| Sankey Diagrams | Material flow |
| Scatter Plots | Parameter relationships |
| Sensitivity Curves | Process optimization |
| Comparative Charts | Quality assessment |
| ESG Charts | Sustainability performance |

All charts are designed to use actual experimental data or explicitly identified simulation results.

---

# ◈ TECHNOLOGY STACK

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript |
| Interface | Tailwind CSS |
| Visualization | Recharts, Plotly |
| Animation | Framer Motion |
| Backend | Python, FastAPI |
| Scientific Computing | NumPy, SciPy, Pandas |
| Database | SQLite / PostgreSQL |
| Computational Analysis | MATLAB |
| Process Visualization | SVG / React Flow |
| Reporting | PDF, CSV, Excel |

*Adjust this list to match the actual dependencies implemented in the repository.*

---

# ◈ PROJECT STRUCTURE

```text
biodiesel-engineering-suite/
│
├── frontend/
│   ├── components/
│   ├── pages/
│   ├── dashboard/
│   ├── visualization/
│   ├── flowsheet/
│   └── styles/
│
├── backend/
│   ├── api/
│   ├── calculations/
│   ├── chemistry/
│   ├── stoichiometry/
│   ├── material_balance/
│   ├── thermodynamics/
│   ├── reactor/
│   ├── separation/
│   ├── optimization/
│   ├── sustainability/
│   └── reporting/
│
├── matlab/
│   ├── generated_scripts/
│   └── analysis_templates/
│
├── database/
│   └── schema/
│
├── documentation/
│   ├── architecture/
│   ├── equations/
│   └── process_flow/
│
├── tests/
│
├── README.md
└── LICENSE
```

*Illustrative target architecture; adapt paths to the actual implementation.*

---

# ◈ FUTURE DEVELOPMENT ROADMAP

### Phase I — Experimental Analytics
- Experimental batch management.
- Engineering calculations.
- Material balance.
- Biodiesel quality analysis.

### Phase II — Process Engineering
- Reactor modelling.
- Thermodynamic analysis.
- Separation modelling.
- Process optimization.

### Phase III — Computational Integration
- Automated MATLAB generation.
- Advanced scientific visualization.
- Model validation.
- Digital twin development.

### Phase IV — Industrial Intelligence
- Process monitoring integration.
- Advanced sustainability assessment.
- Instrument data connectivity.
- Extended process simulation.
- Industrial-scale engineering studies.

---

# ◈ ENGINEERING PRINCIPLES

The platform follows several fundamental principles:

1. Experimental measurements must remain distinguishable from estimated values.
2. Every calculation must have a traceable engineering equation.
3. All material balance calculations must respect conservation of mass.
4. Theoretical predictions must state their assumptions.
5. Laboratory-dependent properties must not be fabricated.
6. Simulation results must not be represented as experimental validation.
7. Sustainability estimates must have documented system boundaries.

Scientific accuracy and engineering transparency take priority over visual presentation.

---

# ◈ PROJECT SIGNIFICANCE

Waste cooking oil represents a potentially valuable secondary feedstock for renewable fuel production.

The integration of experimental transesterification, chemical process calculations, industrial process visualization, and computational analysis provides an opportunity to explore biodiesel production beyond conventional laboratory-scale experimentation.

Biodiesel Engineering Suite aims to bridge the gap between laboratory experimentation, process engineering, and digital scientific computation.

It provides a structured environment for engineering analysis, technical evaluation, and future process development.

---

## ◈ PROJECT IDENTITY

**Project:** Biodiesel Engineering Suite

**Domain:** Chemical Engineering & Process Development

**Primary Process:** Transesterification of Waste Cooking Oil

**Computational Environment:** MATLAB & Python

**Application:** Experimental Analysis, Process Simulation & Digital Quality Assessment

**Development Focus:** Sustainable Fuel Engineering

---

<p align="center">
  <b>ENGINEERING THE TRANSITION FROM WASTE TO VALUE.</b>
  <br/>
  <i>Experimental Science. Computational Engineering. Sustainable Process Development.</i>
</p>
