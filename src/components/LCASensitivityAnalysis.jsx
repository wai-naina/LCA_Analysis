import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Download, Calculator } from 'lucide-react';

const LCASensitivityAnalysis = () => {
  const [baseElectricity, setBaseElectricity] = useState(500);
  const [baseSorbent, setBaseSorbent] = useState(2.0);
  const [baseGridFactor, setBaseGridFactor] = useState(0.35);

  const calcElectricityEmissions = (elec, grid) => elec * grid;
  const calcSorbentEmissions = (lifetime) => 50 / lifetime;

  const calcNetRemoval = (elec, sorbent, grid) => {
    const elecEmissions = calcElectricityEmissions(elec, grid);
    const sorbentEmissions = calcSorbentEmissions(sorbent);
    const totalEmissions = elecEmissions + sorbentEmissions;
    const netRemoval = 1000 - totalEmissions;
    return {
      elecEmissions,
      sorbentEmissions,
      totalEmissions,
      netRemoval,
      removalEfficiency: (netRemoval / 1000) * 100
    };
  };

  const baseline = calcNetRemoval(baseElectricity, baseSorbent, baseGridFactor);

  const electricityRange = [450, 475, 500, 525, 550];
  const sorbentRange = [1.5, 1.75, 2.0, 2.25, 2.5];
  const gridRange = [0.25, 0.30, 0.35, 0.40, 0.45];

  const oatElectricity = electricityRange.map(e => ({
    value: e,
    ...calcNetRemoval(e, baseSorbent, baseGridFactor),
    label: `${e} kWh`
  }));

  const oatSorbent = sorbentRange.map(s => ({
    value: s,
    ...calcNetRemoval(baseElectricity, s, baseGridFactor),
    label: `${s} yrs`
  }));

  const oatGrid = gridRange.map(g => ({
    value: g,
    ...calcNetRemoval(baseElectricity, baseSorbent, g),
    label: `${g} kg/kWh`
  }));

  const tornadoData = [
    {
      parameter: 'Grid Emission Factor',
      low: calcNetRemoval(baseElectricity, baseSorbent, 0.25).netRemoval - baseline.netRemoval,
      high: calcNetRemoval(baseElectricity, baseSorbent, 0.45).netRemoval - baseline.netRemoval,
      range: Math.abs(
        calcNetRemoval(baseElectricity, baseSorbent, 0.45).netRemoval -
        calcNetRemoval(baseElectricity, baseSorbent, 0.25).netRemoval
      )
    },
    {
      parameter: 'Electricity Consumption',
      low: calcNetRemoval(450, baseSorbent, baseGridFactor).netRemoval - baseline.netRemoval,
      high: calcNetRemoval(550, baseSorbent, baseGridFactor).netRemoval - baseline.netRemoval,
      range: Math.abs(
        calcNetRemoval(550, baseSorbent, baseGridFactor).netRemoval -
        calcNetRemoval(450, baseSorbent, baseGridFactor).netRemoval
      )
    },
    {
      parameter: 'Sorbent Lifetime',
      low: calcNetRemoval(baseElectricity, 1.5, baseGridFactor).netRemoval - baseline.netRemoval,
      high: calcNetRemoval(baseElectricity, 2.5, baseGridFactor).netRemoval - baseline.netRemoval,
      range: Math.abs(
        calcNetRemoval(baseElectricity, 2.5, baseGridFactor).netRemoval -
        calcNetRemoval(baseElectricity, 1.5, baseGridFactor).netRemoval
      )
    }
  ].sort((a, b) => b.range - a.range);

  const twoWaySensitivity = useMemo(() => {
    const data = [];
    electricityRange.forEach(e => {
      gridRange.forEach(g => {
        data.push({
          electricity: e,
          gridFactor: g,
          ...calcNetRemoval(e, baseSorbent, g)
        });
      });
    });
    return data;
  }, [baseSorbent]);

  const exportToCSV = () => {
    let csv = 'MRV LCA SENSITIVITY ANALYSIS\n\n';
    csv += 'BASELINE PARAMETERS\n';
    csv += 'Parameter,Value,Unit\n';
    csv += `Electricity Consumption,${baseElectricity},kWh/tCO2\n`;
    csv += `Sorbent Lifetime,${baseSorbent},years\n`;
    csv += `Grid Emission Factor,${baseGridFactor},kg CO2/kWh\n\n`;

    csv += 'BASELINE RESULTS\n';
    csv += 'Metric,Value,Unit\n';
    csv += `Electricity Emissions,${baseline.elecEmissions.toFixed(2)},kg CO2/tCO2\n`;
    csv += `Sorbent Emissions,${baseline.sorbentEmissions.toFixed(2)},kg CO2/tCO2\n`;
    csv += `Total Emissions,${baseline.totalEmissions.toFixed(2)},kg CO2/tCO2\n`;
    csv += `Net Removal,${baseline.netRemoval.toFixed(2)},kg CO2/tCO2\n`;
    csv += `Removal Efficiency,${baseline.removalEfficiency.toFixed(2)},%\n\n`;

    csv += 'ONE-AT-A-TIME SENSITIVITY: ELECTRICITY CONSUMPTION\n';
    csv += 'Electricity (kWh/tCO2),Electricity Emissions,Sorbent Emissions,Total Emissions,Net Removal,Efficiency (%)\n';
    oatElectricity.forEach(row => {
      csv += `${row.value},${row.elecEmissions.toFixed(2)},${row.sorbentEmissions.toFixed(2)},${row.totalEmissions.toFixed(2)},${row.netRemoval.toFixed(2)},${row.removalEfficiency.toFixed(2)}\n`;
    });
    csv += '\n';

    csv += 'ONE-AT-A-TIME SENSITIVITY: SORBENT LIFETIME\n';
    csv += 'Sorbent Lifetime (years),Electricity Emissions,Sorbent Emissions,Total Emissions,Net Removal,Efficiency (%)\n';
    oatSorbent.forEach(row => {
      csv += `${row.value},${row.elecEmissions.toFixed(2)},${row.sorbentEmissions.toFixed(2)},${row.totalEmissions.toFixed(2)},${row.netRemoval.toFixed(2)},${row.removalEfficiency.toFixed(2)}\n`;
    });
    csv += '\n';

    csv += 'ONE-AT-A-TIME SENSITIVITY: GRID EMISSION FACTOR\n';
    csv += 'Grid Factor (kg CO2/kWh),Electricity Emissions,Sorbent Emissions,Total Emissions,Net Removal,Efficiency (%)\n';
    oatGrid.forEach(row => {
      csv += `${row.value},${row.elecEmissions.toFixed(2)},${row.sorbentEmissions.toFixed(2)},${row.totalEmissions.toFixed(2)},${row.netRemoval.toFixed(2)},${row.removalEfficiency.toFixed(2)}\n`;
    });
    csv += '\n';

    csv += 'TORNADO ANALYSIS (Ranked by Impact)\n';
    csv += 'Parameter,Low Impact (kg CO2),High Impact (kg CO2),Total Range (kg CO2)\n';
    tornadoData.forEach(row => {
      csv += `${row.parameter},${row.low.toFixed(2)},${row.high.toFixed(2)},${row.range.toFixed(2)}\n`;
    });
    csv += '\n';

    csv += 'TWO-WAY SENSITIVITY: ELECTRICITY vs GRID FACTOR\n';
    csv += 'Electricity (kWh/tCO2),Grid Factor (kg CO2/kWh),Net Removal (kg CO2/tCO2)\n';
    twoWaySensitivity.forEach(row => {
      csv += `${row.electricity},${row.gridFactor},${row.netRemoval.toFixed(2)}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'MRV_LCA_Analysis.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full max-w-7xl mx-auto p-6 bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Calculator className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-800">MRV LCA Sensitivity Analysis</h1>
          </div>
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export to CSV
          </button>
        </div>
        <p className="text-gray-600">2,000 tCO₂/yr Geothermal DAC Plant - Kenya</p>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Baseline Parameters</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Electricity Consumption (kWh/tCO₂)
            </label>
            <input
              type="number"
              value={baseElectricity}
              onChange={(e) => setBaseElectricity(Number(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
            <p className="text-xs text-gray-500 mt-1">Range: 450 - 550 (±50)</p>
          </div>

          <div className="bg-green-50 p-4 rounded-lg">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Sorbent Lifetime (years)
            </label>
            <input
              type="number"
              step="0.1"
              value={baseSorbent}
              onChange={(e) => setBaseSorbent(Number(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
            <p className="text-xs text-gray-500 mt-1">Range: 1.5 - 2.5 (±0.5)</p>
          </div>

          <div className="bg-purple-50 p-4 rounded-lg">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Grid Emission Factor (kg CO₂/kWh)
            </label>
            <input
              type="number"
              step="0.01"
              value={baseGridFactor}
              onChange={(e) => setBaseGridFactor(Number(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
            <p className="text-xs text-gray-500 mt-1">Range: 0.25 - 0.45 (±0.10)</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Baseline Results</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-red-50 p-4 rounded-lg text-center">
            <p className="text-sm text-gray-600 mb-1">Electricity Emissions</p>
            <p className="text-2xl font-bold text-red-600">{baseline.elecEmissions.toFixed(1)}</p>
            <p className="text-xs text-gray-500">kg CO₂/tCO₂</p>
          </div>

          <div className="bg-orange-50 p-4 rounded-lg text-center">
            <p className="text-sm text-gray-600 mb-1">Sorbent Emissions</p>
            <p className="text-2xl font-bold text-orange-600">{baseline.sorbentEmissions.toFixed(1)}</p>
            <p className="text-xs text-gray-500">kg CO₂/tCO₂</p>
          </div>

          <div className="bg-yellow-50 p-4 rounded-lg text-center">
            <p className="text-sm text-gray-600 mb-1">Total Emissions</p>
            <p className="text-2xl font-bold text-yellow-600">{baseline.totalEmissions.toFixed(1)}</p>
            <p className="text-xs text-gray-500">kg CO₂/tCO₂</p>
          </div>

          <div className="bg-green-50 p-4 rounded-lg text-center">
            <p className="text-sm text-gray-600 mb-1">Net Removal</p>
            <p className="text-2xl font-bold text-green-600">{baseline.netRemoval.toFixed(1)}</p>
            <p className="text-xs text-gray-500">kg CO₂/tCO₂</p>
          </div>

          <div className="bg-blue-50 p-4 rounded-lg text-center">
            <p className="text-sm text-gray-600 mb-1">Efficiency</p>
            <p className="text-2xl font-bold text-blue-600">{baseline.removalEfficiency.toFixed(1)}%</p>
            <p className="text-xs text-gray-500">of captured</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Tornado Diagram - Parameter Impact Ranking</h2>
        <p className="text-sm text-gray-600 mb-4">Shows deviation from baseline net removal when each parameter varies across its range</p>
        <div className="space-y-4">
          {tornadoData.map((item, idx) => (
            <div key={idx} className="space-y-2">
              <p className="text-sm font-semibold text-gray-700">{item.parameter}</p>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 w-16 text-right">{item.low.toFixed(1)} kg</span>
                <div className="flex-1 flex items-center justify-center relative h-8 bg-gray-100 rounded">
                  <div
                    className="absolute left-1/2 h-full bg-gradient-to-r from-red-400 to-green-400 rounded"
                    style={{
                      width: `${(Math.abs(item.high - item.low) / (tornadoData[0].range)) * 50}%`,
                      marginLeft: item.low < 0 ? `${(item.low / tornadoData[0].range) * 50}%` : 0,
                      marginRight: item.high < 0 ? `${(-item.high / tornadoData[0].range) * 50}%` : 0
                    }}
                  />
                  <span className="absolute text-xs font-semibold text-gray-700">
                    Range: {item.range.toFixed(1)} kg
                  </span>
                </div>
                <span className="text-xs text-gray-500 w-16">{item.high.toFixed(1)} kg</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">OAT Sensitivity: Electricity Consumption</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={oatElectricity}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis label={{ value: 'Net Removal (kg CO₂)', angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="netRemoval" stroke="#3b82f6" strokeWidth={2} name="Net Removal" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">OAT Sensitivity: Sorbent Lifetime</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={oatSorbent}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis label={{ value: 'Net Removal (kg CO₂)', angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="netRemoval" stroke="#10b981" strokeWidth={2} name="Net Removal" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">OAT Sensitivity: Grid Emission Factor</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={oatGrid}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" />
            <YAxis label={{ value: 'Net Removal (kg CO₂)', angle: -90, position: 'insideLeft' }} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="netRemoval" stroke="#8b5cf6" strokeWidth={2} name="Net Removal" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Sensitivity Summary Table</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3 text-left">Parameter</th>
                <th className="p-3 text-center">Low Value</th>
                <th className="p-3 text-center">Baseline</th>
                <th className="p-3 text-center">High Value</th>
                <th className="p-3 text-center">Impact Range</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              <tr>
                <td className="p-3 font-semibold">Electricity (kWh/tCO₂)</td>
                <td className="p-3 text-center">{oatElectricity[0].netRemoval.toFixed(1)}</td>
                <td className="p-3 text-center bg-blue-50 font-semibold">{baseline.netRemoval.toFixed(1)}</td>
                <td className="p-3 text-center">{oatElectricity[4].netRemoval.toFixed(1)}</td>
                <td className="p-3 text-center font-semibold text-blue-600">
                  {(oatElectricity[4].netRemoval - oatElectricity[0].netRemoval).toFixed(1)}
                </td>
              </tr>
              <tr>
                <td className="p-3 font-semibold">Sorbent Lifetime (years)</td>
                <td className="p-3 text-center">{oatSorbent[0].netRemoval.toFixed(1)}</td>
                <td className="p-3 text-center bg-green-50 font-semibold">{baseline.netRemoval.toFixed(1)}</td>
                <td className="p-3 text-center">{oatSorbent[4].netRemoval.toFixed(1)}</td>
                <td className="p-3 text-center font-semibold text-green-600">
                  {(oatSorbent[4].netRemoval - oatSorbent[0].netRemoval).toFixed(1)}
                </td>
              </tr>
              <tr>
                <td className="p-3 font-semibold">Grid Factor (kg CO₂/kWh)</td>
                <td className="p-3 text-center">{oatGrid[0].netRemoval.toFixed(1)}</td>
                <td className="p-3 text-center bg-purple-50 font-semibold">{baseline.netRemoval.toFixed(1)}</td>
                <td className="p-3 text-center">{oatGrid[4].netRemoval.toFixed(1)}</td>
                <td className="p-3 text-center font-semibold text-purple-600">
                  {(oatGrid[4].netRemoval - oatGrid[0].netRemoval).toFixed(1)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg shadow-lg p-6 text-white">
        <h2 className="text-xl font-bold mb-4">Key Findings</h2>
        <div className="space-y-2">
          <p><strong>Highest Impact Parameter:</strong> {tornadoData[0].parameter} (Range: {tornadoData[0].range.toFixed(1)} kg CO₂)</p>
          <p><strong>Baseline Net Removal:</strong> {baseline.netRemoval.toFixed(1)} kg CO₂ per tonne captured ({baseline.removalEfficiency.toFixed(1)}% efficiency)</p>
          <p><strong>Best Case Scenario:</strong> {Math.max(...oatElectricity.map(d => d.netRemoval), ...oatSorbent.map(d => d.netRemoval), ...oatGrid.map(d => d.netRemoval)).toFixed(1)} kg CO₂ net removal</p>
          <p><strong>Worst Case Scenario:</strong> {Math.min(...oatElectricity.map(d => d.netRemoval), ...oatSorbent.map(d => d.netRemoval), ...oatGrid.map(d => d.netRemoval)).toFixed(1)} kg CO₂ net removal</p>
          <p className="text-sm mt-4 pt-4 border-t border-white/30">
            <strong>Note:</strong> This deterministic analysis doesn't capture interaction effects or probability distributions.
            A Monte Carlo simulation would provide confidence intervals and tail risk assessment.
          </p>
        </div>
      </div>
    </div>
  );
};

export default LCASensitivityAnalysis;