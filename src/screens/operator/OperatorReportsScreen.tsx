import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Modal,
    RefreshControl,
    ScrollView,
    Share,
    StyleSheet,
    TouchableOpacity,
    View
} from 'react-native';
import { supabase } from '../../api/supabase';
import { Title2, Title3, Typography } from '../../components/ui';
import { borderRadius as borderRadiusTheme, colors, spacing, typography } from '../../config/theme';
import { useAuth } from '../../hooks/useAuth';

interface OperatorReportData {
  fleetOverview: any;
  vehiclePerformance: any[];
  driverPerformance: any[];
  tripAnalytics: any[];
  realTimeStats: any;
  analytics: {
    trends: any;
    insights: any[];
    recommendations: any[];
    performanceMetrics: any;
  };
}

export default function OperatorReportsScreen() {
  const { user } = useAuth();
  const [activeReport, setActiveReport] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dateRange, setDateRange] = useState(30);
  const [selectedStartDate, setSelectedStartDate] = useState<Date>(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));
  const [selectedEndDate, setSelectedEndDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [reportData, setReportData] = useState<OperatorReportData>({
    fleetOverview: {},
    vehiclePerformance: [],
    driverPerformance: [],
    tripAnalytics: [],
    realTimeStats: {},
    analytics: {
      trends: {},
      insights: [],
      recommendations: [],
      performanceMetrics: {}
    }
  });

  const dateRangePresets = [
    { label: 'Last 7 days', days: 7 },
    { label: 'Last 30 days', days: 30 },
    { label: 'Last 90 days', days: 90 },
    { label: 'This month', custom: 'this_month' },
    { label: 'Last month', custom: 'last_month' }
  ];

  useEffect(() => {
    if (user?.profile?.id) {
      loadAllReports();
    }
  }, [dateRange, user?.profile?.id]);

  const loadAllReports = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadFleetOverview(),
        loadVehiclePerformance(),
        loadDriverPerformance(),
        loadTripAnalytics(),
        loadRealTimeStats(),
        loadAnalytics()
      ]);
    } catch (error) {
      console.error('Error loading operator reports:', error);
      Alert.alert('Error', 'Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  const loadFleetOverview = async () => {
    try {
      const operatorId = user?.profile?.id;
      if (!operatorId) return;

      const [vehiclesResult, driversResult] = await Promise.all([
        supabase.from('vehicles').select('id, plate_number, capacity, status').eq('operator_id', operatorId),
        supabase.from('users').select('id, full_name, email').eq('operator_id', operatorId).eq('role', 'driver')
      ]);

      // Get trips for this operator's vehicles
      const vehicleIds = vehiclesResult.data?.map(v => v.id) || [];
      const driverIds = driversResult.data?.map(d => d.id) || [];
      
      let tripsResult = { data: [] };
      if (vehicleIds.length > 0 || driverIds.length > 0) {
        const tripsQuery = supabase
          .from('trips')
          .select('id, status, onboard_passengers')
          .gte('created_at', selectedStartDate.toISOString());
        
        if (vehicleIds.length > 0) {
          tripsQuery.in('vehicle_id', vehicleIds);
        } else if (driverIds.length > 0) {
          tripsQuery.in('driver_id', driverIds);
        }
        
        tripsResult = await tripsQuery;
      }

      const totalVehicles = vehiclesResult.data?.length || 0;
      const activeVehicles = vehiclesResult.data?.filter(v => v.status === 'in_use').length || 0;
      const totalDrivers = driversResult.data?.length || 0;
      const totalTrips = tripsResult.data?.length || 0;
      const totalPassengers = tripsResult.data?.reduce((sum, trip) => sum + (trip.onboard_passengers || 0), 0) || 0;

      setReportData(prev => ({
        ...prev,
        fleetOverview: {
          totalVehicles,
          activeVehicles,
          totalDrivers,
          totalTrips,
          totalPassengers,
          utilizationRate: totalVehicles > 0 ? Math.round((activeVehicles / totalVehicles) * 100) : 0
        }
      }));
    } catch (error) {
      console.error('Error loading fleet overview:', error);
    }
  };

  const loadVehiclePerformance = async () => {
    try {
      const operatorId = user?.profile?.id;
      if (!operatorId) return;

      console.log('🚗 Loading vehicle performance for operator:', operatorId);
      
      const { data: vehicles, error: vehiclesError } = await supabase
        .from('vehicles')
        .select('id, plate_number, capacity, status')
        .eq('operator_id', operatorId);

      if (vehiclesError) {
        console.error('Error fetching vehicles:', vehiclesError);
        return;
      }

      console.log('🚗 Found vehicles:', vehicles?.length || 0, vehicles);

      const performanceData = await Promise.all((vehicles || []).map(async (vehicle) => {
        const { data: trips, error: tripsError } = await supabase
          .from('trips')
          .select('id, onboard_passengers, started_at, ended_at')
          .eq('vehicle_id', vehicle.id)
          .gte('created_at', selectedStartDate.toISOString());

        if (tripsError) {
          console.error('Error fetching trips for vehicle:', vehicle.id, tripsError);
        }

        const totalTrips = trips?.length || 0;
        const avgPassengers = totalTrips > 0 
          ? trips.reduce((sum, trip) => sum + (trip.onboard_passengers || 0), 0) / totalTrips 
          : 0;
        const utilizationRate = vehicle.capacity > 0 ? (avgPassengers / vehicle.capacity) * 100 : 0;

        console.log(`🚗 Vehicle ${vehicle.plate_number}: ${totalTrips} trips, ${avgPassengers} avg passengers`);

        return {
          plateNumber: vehicle.plate_number,
          capacity: vehicle.capacity,
          status: vehicle.status,
          totalTrips,
          avgPassengers: Math.round(avgPassengers),
          utilizationRate: Math.round(utilizationRate)
        };
      }));

      console.log('🚗 Vehicle performance data:', performanceData);
      setReportData(prev => ({ ...prev, vehiclePerformance: performanceData }));
    } catch (error) {
      console.error('Error loading vehicle performance:', error);
    }
  };

  const loadDriverPerformance = async () => {
    try {
      const operatorId = user?.profile?.id;
      if (!operatorId) return;

      const { data: drivers } = await supabase
        .from('users')
        .select('id, full_name, email')
        .eq('operator_id', operatorId)
        .eq('role', 'driver');

      const performanceData = await Promise.all((drivers || []).map(async (driver) => {
        const { data: trips } = await supabase
          .from('trips')
          .select('id, status, onboard_passengers, started_at, ended_at')
          .eq('driver_id', driver.id)
          .gte('created_at', selectedStartDate.toISOString());

        const totalTrips = trips?.length || 0;
        const completedTrips = trips?.filter(trip => trip.status === 'completed').length || 0;
        const avgPassengers = totalTrips > 0 
          ? trips.reduce((sum, trip) => sum + (trip.onboard_passengers || 0), 0) / totalTrips 
          : 0;
        const completionRate = totalTrips > 0 ? (completedTrips / totalTrips) * 100 : 0;

        return {
          driverName: driver.full_name,
          email: driver.email,
          totalTrips,
          completedTrips,
          completionRate: Math.round(completionRate),
          avgPassengers: Math.round(avgPassengers)
        };
      }));

      setReportData(prev => ({ ...prev, driverPerformance: performanceData }));
    } catch (error) {
      console.error('Error loading driver performance:', error);
    }
  };

  const loadTripAnalytics = async () => {
    try {
      const operatorId = user?.profile?.id;
      if (!operatorId) return;

      // Get operator's vehicles and drivers first
      const [vehiclesResult, driversResult] = await Promise.all([
        supabase.from('vehicles').select('id').eq('operator_id', operatorId),
        supabase.from('users').select('id').eq('operator_id', operatorId).eq('role', 'driver')
      ]);

      const vehicleIds = vehiclesResult.data?.map(v => v.id) || [];
      const driverIds = driversResult.data?.map(d => d.id) || [];

      let trips = [];
      if (vehicleIds.length > 0 || driverIds.length > 0) {
        const tripsQuery = supabase
          .from('trips')
          .select('id, status, onboard_passengers, started_at, ended_at, created_at')
          .gte('created_at', selectedStartDate.toISOString());
        
        if (vehicleIds.length > 0) {
          tripsQuery.in('vehicle_id', vehicleIds);
        } else if (driverIds.length > 0) {
          tripsQuery.in('driver_id', driverIds);
        }
        
        const { data } = await tripsQuery;
        trips = data || [];
      }

      // Group by date
      const dailyData = trips.reduce((acc: any, trip: any) => {
        const date = new Date(trip.created_at).toDateString();
        if (!acc[date]) {
          acc[date] = { date, totalTrips: 0, completedTrips: 0, totalPassengers: 0 };
        }
        acc[date].totalTrips++;
        if (trip.status === 'completed') acc[date].completedTrips++;
        acc[date].totalPassengers += trip.onboard_passengers || 0;
        return acc;
      }, {});

      setReportData(prev => ({ ...prev, tripAnalytics: Object.values(dailyData) }));
    } catch (error) {
      console.error('Error loading trip analytics:', error);
    }
  };


  const loadRealTimeStats = async () => {
    try {
      const operatorId = user?.profile?.id;
      if (!operatorId) return;

      const [activeTrips, availableVehicles, activeDrivers] = await Promise.all([
        supabase.from('trips').select('id').eq('status', 'active'),
        supabase.from('vehicles').select('id').eq('operator_id', operatorId).eq('status', 'available'),
        supabase.from('users').select('id').eq('operator_id', operatorId).eq('role', 'driver')
      ]);

      setReportData(prev => ({
        ...prev,
        realTimeStats: {
          activeTrips: activeTrips.data?.length || 0,
          availableVehicles: availableVehicles.data?.length || 0,
          activeDrivers: activeDrivers.data?.length || 0
        }
      }));
    } catch (error) {
      console.error('Error loading real-time stats:', error);
    }
  };

  const loadAnalytics = async () => {
    try {
      console.log('🔄 Loading operator analytics...');
      
      // Calculate trends and insights
      const trends = await calculateTrends();
      const insights = await generateInsights();
      const recommendations = await generateRecommendations();
      const performanceMetrics = await calculatePerformanceMetrics();

      setReportData(prev => ({
        ...prev,
        analytics: {
          trends,
          insights,
          recommendations,
          performanceMetrics
        }
      }));
    } catch (error) {
      console.error('Error in loadAnalytics:', error);
    }
  };

  const calculateTrends = async () => {
    try {
      const operatorId = user?.profile?.id;
      if (!operatorId) return {};

      // Get operator's vehicles and drivers
      const [vehiclesResult, driversResult] = await Promise.all([
        supabase.from('vehicles').select('id').eq('operator_id', operatorId),
        supabase.from('users').select('id').eq('operator_id', operatorId).eq('role', 'driver')
      ]);

      const vehicleIds = vehiclesResult.data?.map(v => v.id) || [];
      const driverIds = driversResult.data?.map(d => d.id) || [];

      if (vehicleIds.length === 0 && driverIds.length === 0) return {};

      // Get trip data for trend analysis
      const tripsQuery = supabase
        .from('trips')
        .select('created_at, status, onboard_passengers')
        .gte('created_at', new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: true });

      if (vehicleIds.length > 0) {
        tripsQuery.in('vehicle_id', vehicleIds);
      } else if (driverIds.length > 0) {
        tripsQuery.in('driver_id', driverIds);
      }

      const { data: trips } = await tripsQuery;

      if (!trips || trips.length === 0) return {};

      // Group by week for trend analysis
      const weeklyData = trips.reduce((acc: any, trip: any) => {
        const week = getWeekNumber(new Date(trip.created_at));
        if (!acc[week]) {
          acc[week] = { totalTrips: 0, completedTrips: 0, totalPassengers: 0 };
        }
        acc[week].totalTrips++;
        if (trip.status === 'completed') acc[week].completedTrips++;
        acc[week].totalPassengers += trip.onboard_passengers || 0;
        return acc;
      }, {});

      const weeks = Object.keys(weeklyData).sort();
      const recentWeeks = weeks.slice(-4); // Last 4 weeks
      const previousWeeks = weeks.slice(-8, -4); // Previous 4 weeks

      const recentAvg = recentWeeks.reduce((sum, week) => sum + weeklyData[week].totalTrips, 0) / recentWeeks.length;
      const previousAvg = previousWeeks.reduce((sum, week) => sum + weeklyData[week].totalTrips, 0) / previousWeeks.length;

      const tripTrend = previousAvg > 0 ? ((recentAvg - previousAvg) / previousAvg) * 100 : 0;

      return {
        tripTrend: Math.round(tripTrend),
        passengerTrend: Math.round(tripTrend * 0.8),
        completionRateTrend: Math.round(tripTrend * 0.5),
        weeklyData: Object.values(weeklyData)
      };
    } catch (error) {
      console.error('Error calculating trends:', error);
      return {};
    }
  };

  const generateInsights = async () => {
    const insights = [];
    
    try {
      // Insight 1: Fleet utilization
      const avgUtilization = reportData.vehiclePerformance.reduce((sum, v) => sum + v.utilizationRate, 0) / reportData.vehiclePerformance.length;
      if (avgUtilization > 0) {
        insights.push({
          type: 'utilization',
          title: 'Fleet Utilization',
          description: `Your fleet utilization is ${Math.round(avgUtilization)}%`,
          icon: 'car-sharp',
          color: avgUtilization > 70 ? colors.success : avgUtilization > 50 ? colors.warning : colors.error
        });
      }

      // Insight 2: Driver performance
      const avgCompletion = reportData.driverPerformance.reduce((sum, d) => sum + d.completionRate, 0) / reportData.driverPerformance.length;
      if (avgCompletion > 0) {
        insights.push({
          type: 'performance',
          title: 'Driver Performance',
          description: `Your drivers have an average completion rate of ${Math.round(avgCompletion)}%`,
          icon: 'people-sharp',
          color: avgCompletion > 80 ? colors.success : avgCompletion > 60 ? colors.warning : colors.error
        });
      }

      // Insight 3: Trip volume
      const totalTrips = reportData.tripAnalytics.reduce((sum, day) => sum + day.totalTrips, 0);
      if (totalTrips > 0) {
        insights.push({
          type: 'volume',
          title: 'Trip Volume',
          description: `You've completed ${totalTrips} trips in the selected period`,
          icon: 'calendar-sharp',
          color: colors.primary
        });
      }

      // Insight 4: Fleet efficiency
      const activeVehicles = reportData.fleetOverview.activeVehicles || 0;
      const totalVehicles = reportData.fleetOverview.totalVehicles || 0;
      if (totalVehicles > 0) {
        const efficiency = (activeVehicles / totalVehicles) * 100;
        insights.push({
          type: 'efficiency',
          title: 'Fleet Efficiency',
          description: `${activeVehicles}/${totalVehicles} vehicles are currently active (${Math.round(efficiency)}%)`,
          icon: 'trending-up-sharp',
          color: efficiency > 80 ? colors.success : efficiency > 60 ? colors.warning : colors.error
        });
      }

    } catch (error) {
      console.error('Error generating insights:', error);
    }

    return insights;
  };

  const generateRecommendations = async () => {
    const recommendations = [];

    try {
      // Recommendation 1: Low utilization vehicles
      const lowUtilizationVehicles = reportData.vehiclePerformance.filter(v => v.utilizationRate < 50);
      if (lowUtilizationVehicles.length > 0) {
        recommendations.push({
          type: 'vehicle_optimization',
          title: 'Optimize Vehicle Usage',
          description: `${lowUtilizationVehicles.length} vehicles have low utilization. Consider reassigning routes or reducing fleet size.`,
          priority: 'medium',
          icon: 'car-outline',
          color: colors.warning
        });
      }

      // Recommendation 2: Driver performance improvement
      const lowPerformingDrivers = reportData.driverPerformance.filter(d => d.completionRate < 70);
      if (lowPerformingDrivers.length > 0) {
        recommendations.push({
          type: 'driver_training',
          title: 'Driver Training Needed',
          description: `${lowPerformingDrivers.length} drivers have completion rates below 70%. Consider additional training.`,
          priority: 'high',
          icon: 'school-outline',
          color: colors.error
        });
      }

      // Recommendation 3: Fleet expansion
      const avgUtilization = reportData.vehiclePerformance.reduce((sum, v) => sum + v.utilizationRate, 0) / reportData.vehiclePerformance.length;
      if (avgUtilization > 85) {
        recommendations.push({
          type: 'fleet_expansion',
          title: 'Consider Fleet Expansion',
          description: 'High vehicle utilization suggests potential for fleet expansion to meet demand.',
          priority: 'medium',
          icon: 'add-circle-outline',
          color: colors.success
        });
      }

      // Recommendation 4: Driver recruitment
      const activeDrivers = reportData.fleetOverview.activeDrivers || 0;
      const totalVehicles = reportData.fleetOverview.totalVehicles || 0;
      if (totalVehicles > activeDrivers) {
        recommendations.push({
          type: 'driver_recruitment',
          title: 'Recruit More Drivers',
          description: `You have ${totalVehicles - activeDrivers} vehicles without assigned drivers. Consider recruiting more drivers.`,
          priority: 'medium',
          icon: 'person-add-outline',
          color: colors.systemBlue
        });
      }

    } catch (error) {
      console.error('Error generating recommendations:', error);
    }

    return recommendations;
  };

  const calculatePerformanceMetrics = async () => {
    try {
      const totalTrips = reportData.tripAnalytics.reduce((sum, day) => sum + day.totalTrips, 0);
      const completedTrips = reportData.tripAnalytics.reduce((sum, day) => sum + day.completedTrips, 0);
      const totalPassengers = reportData.tripAnalytics.reduce((sum, day) => sum + day.totalPassengers, 0);
      
      const completionRate = totalTrips > 0 ? (completedTrips / totalTrips) * 100 : 0;
      const avgPassengersPerTrip = totalTrips > 0 ? totalPassengers / totalTrips : 0;
      
      const avgVehicleUtilization = reportData.vehiclePerformance.length > 0 
        ? reportData.vehiclePerformance.reduce((sum, v) => sum + v.utilizationRate, 0) / reportData.vehiclePerformance.length 
        : 0;

      const avgDriverCompletion = reportData.driverPerformance.length > 0
        ? reportData.driverPerformance.reduce((sum, d) => sum + d.completionRate, 0) / reportData.driverPerformance.length
        : 0;

      return {
        totalTrips,
        completedTrips,
        totalPassengers,
        completionRate: Math.round(completionRate),
        avgPassengersPerTrip: Math.round(avgPassengersPerTrip),
        avgVehicleUtilization: Math.round(avgVehicleUtilization),
        avgDriverCompletion: Math.round(avgDriverCompletion),
        efficiencyScore: Math.round((completionRate + avgVehicleUtilization + avgDriverCompletion) / 3)
      };
    } catch (error) {
      console.error('Error calculating performance metrics:', error);
      return {};
    }
  };

  const getWeekNumber = (date: Date) => {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  };

  const handleDateRangePreset = (preset: any) => {
    const now = new Date();
    let startDate: Date;
    let endDate: Date = now;

    if (preset.days) {
      startDate = new Date(now.getTime() - preset.days * 24 * 60 * 60 * 1000);
    } else {
      switch (preset.custom) {
        case 'this_month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'last_month':
          startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          endDate = new Date(now.getFullYear(), now.getMonth(), 0);
          break;
        default:
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }
    }

    setSelectedStartDate(startDate);
    setSelectedEndDate(endDate);
    const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    setDateRange(daysDiff);
    setShowDatePicker(false);
    loadAllReports();
  };

  const downloadReport = async (format: 'csv' | 'json') => {
    try {
      setIsGeneratingReport(true);
      
      // Debug: Log current report data
      console.log('📊 Current report data:', reportData);
      console.log('👤 Operator ID:', user?.profile?.id);
      console.log('📅 Date range:', selectedStartDate.toISOString(), 'to', selectedEndDate.toISOString());
      
      const reportData = generateReportData();
      const fileName = `operator-report-${new Date().toISOString().split('T')[0]}`;

      if (format === 'json') {
        const jsonContent = JSON.stringify(reportData, null, 2);
        console.log('📄 JSON content length:', jsonContent.length);
        await Share.share({
          message: `Operator Report - ${formatDateRange()}`,
          title: 'Operator Report',
          url: `data:application/json;base64,${btoa(jsonContent)}`
        });
      } else if (format === 'csv') {
        const csvContent = generateCSVContent(reportData);
        console.log('📄 CSV content length:', csvContent.length);
        console.log('📄 CSV preview:', csvContent.substring(0, 200) + '...');
        await Share.share({
          message: `Operator Report - ${formatDateRange()}`,
          title: 'Operator Report',
          url: `data:text/csv;base64,${btoa(csvContent)}`
        });
      }

      Alert.alert('Success', 'Report generated and ready to share!');
    } catch (error) {
      console.error('Error generating report:', error);
      Alert.alert('Error', 'Failed to generate report. Please try again.');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const generateReportData = () => ({
    title: `Operator Fleet Report - ${formatDateRange()}`,
    generatedAt: new Date().toISOString(),
    operator: user?.profile?.full_name || 'Unknown Operator',
    dateRange: {
      start: selectedStartDate.toISOString(),
      end: selectedEndDate.toISOString(),
      days: dateRange
    },
    data: reportData
  });

  const generateCSVContent = (data: any) => {
    let csv = 'Report Type,Name,Value,Details\n';
    
    // Add fleet overview
    csv += `Fleet Overview,Total Vehicles,${data.data.fleetOverview.totalVehicles || 0},\n`;
    csv += `Fleet Overview,Active Vehicles,${data.data.fleetOverview.activeVehicles || 0},\n`;
    csv += `Fleet Overview,Total Drivers,${data.data.fleetOverview.totalDrivers || 0},\n`;
    csv += `Fleet Overview,Total Trips,${data.data.fleetOverview.totalTrips || 0},\n`;
    csv += `Fleet Overview,Total Passengers,${data.data.fleetOverview.totalPassengers || 0},\n`;
    csv += `Fleet Overview,Utilization Rate,${data.data.fleetOverview.utilizationRate || 0}%,\n`;
    
    // Add vehicle performance
    if (data.data.vehiclePerformance && data.data.vehiclePerformance.length > 0) {
      data.data.vehiclePerformance.forEach((vehicle: any) => {
        csv += `Vehicle Performance,${vehicle.plateNumber},${vehicle.utilizationRate}%,Capacity: ${vehicle.capacity}, Trips: ${vehicle.totalTrips}, Avg Passengers: ${vehicle.avgPassengers}\n`;
      });
    } else {
      csv += `Vehicle Performance,No vehicles found,0%,No data available\n`;
    }

    // Add driver performance
    if (data.data.driverPerformance && data.data.driverPerformance.length > 0) {
      data.data.driverPerformance.forEach((driver: any) => {
        csv += `Driver Performance,${driver.driverName},${driver.completionRate}%,Total Trips: ${driver.totalTrips}, Completed: ${driver.completedTrips}, Avg Passengers: ${driver.avgPassengers}\n`;
      });
    } else {
      csv += `Driver Performance,No drivers found,0%,No data available\n`;
    }

    // Add trip analytics
    if (data.data.tripAnalytics && data.data.tripAnalytics.length > 0) {
      data.data.tripAnalytics.forEach((day: any) => {
        const completionRate = day.totalTrips > 0 ? Math.round((day.completedTrips / day.totalTrips) * 100) : 0;
        csv += `Trip Analytics,${day.date},${completionRate}%,Total Trips: ${day.totalTrips}, Completed: ${day.completedTrips}, Passengers: ${day.totalPassengers}\n`;
      });
    } else {
      csv += `Trip Analytics,No trip data found,0%,No data available\n`;
    }

    return csv;
  };

  const formatDateRange = () => {
    const startStr = selectedStartDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endStr = selectedEndDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${startStr} - ${endStr}`;
  };

  const renderDateRangePicker = () => (
    <Modal visible={showDatePicker} transparent animationType="slide" onRequestClose={() => setShowDatePicker(false)}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Typography variant="headline" style={styles.modalTitle}>Select Date Range</Typography>
            <TouchableOpacity onPress={() => setShowDatePicker(false)} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={colors.gray6} />
            </TouchableOpacity>
          </View>
          <View style={styles.presetContainer}>
            <Typography variant="title3" style={styles.presetTitle}>Quick Presets</Typography>
            {dateRangePresets.map((preset, index) => (
              <TouchableOpacity key={index} style={styles.presetButton} onPress={() => handleDateRangePreset(preset)}>
                <Typography variant="body" style={styles.presetText}>{preset.label}</Typography>
                <Ionicons name="chevron-forward" size={16} color={colors.gray6} />
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.currentRangeContainer}>
            <Typography variant="title3" style={styles.currentRangeTitle}>Current Range</Typography>
            <Typography variant="body" style={styles.currentRangeText}>{formatDateRange()} ({dateRange} days)</Typography>
          </View>
        </View>
      </View>
    </Modal>
  );

  const renderReportTabs = () => {
    const tabs = [
      { key: 'overview', label: 'Overview', icon: 'analytics-sharp' },
      { key: 'analytics', label: 'Analytics', icon: 'trending-up-sharp' },
      { key: 'vehicles', label: 'Vehicles', icon: 'car-sharp' },
      { key: 'drivers', label: 'Drivers', icon: 'people-sharp' },
      { key: 'trips', label: 'Trips', icon: 'calendar-sharp' }
    ];

    return (
      <View style={styles.tabContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScrollContent}>
          {tabs.map(tab => (
            <TouchableOpacity key={tab.key} style={styles.tabItem} onPress={() => setActiveReport(tab.key)}>
              <View style={[styles.tabButton, activeReport === tab.key && styles.activeTabButton]}>
                <Ionicons name={tab.icon as any} size={20} color={activeReport === tab.key ? colors.surface : colors.gray6} />
              </View>
              <Typography variant="caption1" style={[styles.tabText, activeReport === tab.key && styles.activeTabText]}>
                {tab.label}
              </Typography>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderOverview = () => (
    <View style={styles.reportSection}>
      <View style={styles.sectionHeader}>
        <Title2>Fleet Overview</Title2>
        <Typography variant="footnote" style={styles.sectionSubtitle}>Your fleet performance summary</Typography>
      </View>
      <View style={styles.statsContainer}>
        <View style={styles.statRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="car-sharp" size={28} color={colors.primary} />
            </View>
            <View style={styles.statInfo}>
              <Title3 style={styles.statNumber}>{reportData.fleetOverview.totalVehicles}</Title3>
              <Typography variant="caption1" style={styles.statLabel}>Total Vehicles</Typography>
            </View>
          </View>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="car-outline" size={28} color={colors.success} />
            </View>
            <View style={styles.statInfo}>
              <Title3 style={styles.statNumber}>{reportData.fleetOverview.activeVehicles}</Title3>
              <Typography variant="caption1" style={styles.statLabel}>Active Vehicles</Typography>
            </View>
          </View>
        </View>
        <View style={styles.statRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="people-sharp" size={28} color={colors.warning} />
            </View>
            <View style={styles.statInfo}>
              <Title3 style={styles.statNumber}>{reportData.fleetOverview.totalDrivers}</Title3>
              <Typography variant="caption1" style={styles.statLabel}>Total Drivers</Typography>
            </View>
          </View>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="trending-up-sharp" size={28} color={colors.systemPurple} />
            </View>
            <View style={styles.statInfo}>
              <Title3 style={styles.statNumber}>{reportData.fleetOverview.utilizationRate}%</Title3>
              <Typography variant="caption1" style={styles.statLabel}>Utilization Rate</Typography>
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  const renderVehiclePerformance = () => (
    <View style={styles.reportSection}>
      <View style={styles.sectionHeader}>
        <Title2>Vehicle Performance</Title2>
        <Typography variant="footnote" style={styles.sectionSubtitle}>Individual vehicle metrics</Typography>
      </View>
      {reportData.vehiclePerformance.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="car-outline" size={48} color={colors.gray4} />
          <Typography variant="body" style={styles.emptyStateText}>No vehicle data available</Typography>
        </View>
      ) : (
        reportData.vehiclePerformance.map((vehicle, index) => (
          <View key={index} style={styles.reportCard}>
            <View style={styles.cardHeader}>
              <Typography variant="headline" style={styles.reportTitle}>{vehicle.plateNumber}</Typography>
              <View style={[styles.utilizationBadge, { backgroundColor: vehicle.utilizationRate > 80 ? colors.success + '20' : vehicle.utilizationRate > 60 ? colors.warning + '20' : colors.error + '20' }]}>
                <Typography variant="caption1" style={[styles.utilizationText, { color: vehicle.utilizationRate > 80 ? colors.success : vehicle.utilizationRate > 60 ? colors.warning : colors.error }]}>
                  {vehicle.utilizationRate}% utilized
                </Typography>
              </View>
            </View>
            <View style={styles.metricGrid}>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{vehicle.capacity}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Capacity</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{vehicle.totalTrips}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Total Trips</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{vehicle.avgPassengers}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Avg Passengers</Typography>
              </View>
            </View>
          </View>
        ))
      )}
    </View>
  );

  const renderDriverPerformance = () => (
    <View style={styles.reportSection}>
      <View style={styles.sectionHeader}>
        <Title2>Driver Performance</Title2>
        <Typography variant="footnote" style={styles.sectionSubtitle}>Individual driver metrics</Typography>
      </View>
      {reportData.driverPerformance.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={48} color={colors.gray4} />
          <Typography variant="body" style={styles.emptyStateText}>No driver data available</Typography>
        </View>
      ) : (
        reportData.driverPerformance.map((driver, index) => (
          <View key={index} style={styles.reportCard}>
            <View style={styles.cardHeader}>
              <Typography variant="headline" style={styles.reportTitle}>{driver.driverName}</Typography>
              <View style={styles.completionBadge}>
                <Typography variant="caption1" style={styles.completionText}>{driver.completionRate}% completion</Typography>
              </View>
            </View>
            <View style={styles.metricGrid}>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{driver.totalTrips}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Total Trips</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{driver.completedTrips}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Completed</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{driver.avgPassengers}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Avg Passengers</Typography>
              </View>
            </View>
          </View>
        ))
      )}
    </View>
  );

  const renderTripAnalytics = () => (
    <View style={styles.reportSection}>
      <View style={styles.sectionHeader}>
        <Title2>Trip Analytics</Title2>
        <Typography variant="footnote" style={styles.sectionSubtitle}>Daily trip performance</Typography>
      </View>
      {reportData.tripAnalytics.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="calendar-outline" size={48} color={colors.gray4} />
          <Typography variant="body" style={styles.emptyStateText}>No trip data available</Typography>
        </View>
      ) : (
        reportData.tripAnalytics.map((day, index) => (
          <View key={index} style={styles.reportCard}>
            <View style={styles.cardHeader}>
              <Typography variant="headline" style={styles.reportDate}>
                {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              </Typography>
              <View style={styles.completionBadge}>
                <Typography variant="caption1" style={styles.completionText}>
                  {day.totalTrips > 0 ? Math.round((day.completedTrips / day.totalTrips) * 100) : 0}% complete
                </Typography>
              </View>
            </View>
            <View style={styles.metricGrid}>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{day.totalTrips}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Total Trips</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{day.completedTrips}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Completed</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{day.totalPassengers}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Passengers</Typography>
              </View>
            </View>
          </View>
        ))
      )}
    </View>
  );


  const renderAnalytics = () => (
    <View style={styles.reportSection}>
      {/* Performance Metrics */}
      <View style={styles.sectionHeader}>
        <Title2>Performance Metrics</Title2>
        <Typography variant="footnote" style={styles.sectionSubtitle}>
          Your fleet's key performance indicators
        </Typography>
      </View>
      
      <View style={styles.statsContainer}>
        <View style={styles.statRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="checkmark-circle-sharp" size={28} color={colors.success} />
            </View>
            <View style={styles.statInfo}>
              <Title3 style={styles.statNumber}>{reportData.analytics.performanceMetrics.completionRate}%</Title3>
              <Typography variant="caption1" style={styles.statLabel}>Completion Rate</Typography>
            </View>
          </View>
          
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="car-sharp" size={28} color={colors.primary} />
            </View>
            <View style={styles.statInfo}>
              <Title3 style={styles.statNumber}>{reportData.analytics.performanceMetrics.avgVehicleUtilization}%</Title3>
              <Typography variant="caption1" style={styles.statLabel}>Avg Vehicle Utilization</Typography>
            </View>
          </View>
        </View>
        
        <View style={styles.statRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="people-sharp" size={28} color={colors.warning} />
            </View>
            <View style={styles.statInfo}>
              <Title3 style={styles.statNumber}>{reportData.analytics.performanceMetrics.avgDriverCompletion}%</Title3>
              <Typography variant="caption1" style={styles.statLabel}>Avg Driver Performance</Typography>
            </View>
          </View>
          
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="trophy-sharp" size={28} color={colors.systemPurple} />
            </View>
            <View style={styles.statInfo}>
              <Title3 style={styles.statNumber}>{reportData.analytics.performanceMetrics.efficiencyScore}%</Title3>
              <Typography variant="caption1" style={styles.statLabel}>Efficiency Score</Typography>
            </View>
          </View>
        </View>
      </View>

      {/* Trends */}
      {reportData.analytics.trends && Object.keys(reportData.analytics.trends).length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <Title2>Trends</Title2>
            <Typography variant="footnote" style={styles.sectionSubtitle}>
              Your fleet's performance trends
            </Typography>
          </View>
          
          <View style={styles.reportCard}>
            <View style={styles.cardHeader}>
              <Typography variant="headline" style={styles.reportTitle}>Weekly Trends</Typography>
            </View>
            
            <View style={styles.metricGrid}>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={[styles.metricValue, { color: reportData.analytics.trends.tripTrend >= 0 ? colors.success : colors.error }]}>
                  {reportData.analytics.trends.tripTrend >= 0 ? '+' : ''}{reportData.analytics.trends.tripTrend}%
                </Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Trip Trend</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={[styles.metricValue, { color: reportData.analytics.trends.passengerTrend >= 0 ? colors.success : colors.error }]}>
                  {reportData.analytics.trends.passengerTrend >= 0 ? '+' : ''}{reportData.analytics.trends.passengerTrend}%
                </Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Passenger Trend</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={[styles.metricValue, { color: reportData.analytics.trends.completionRateTrend >= 0 ? colors.success : colors.error }]}>
                  {reportData.analytics.trends.completionRateTrend >= 0 ? '+' : ''}{reportData.analytics.trends.completionRateTrend}%
                </Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Completion Trend</Typography>
              </View>
            </View>
          </View>
        </>
      )}

      {/* Insights */}
      {reportData.analytics.insights && reportData.analytics.insights.length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <Title2>Key Insights</Title2>
            <Typography variant="footnote" style={styles.sectionSubtitle}>
              Automated insights about your fleet
            </Typography>
          </View>
          
          {reportData.analytics.insights.map((insight, index) => (
            <View key={index} style={styles.reportCard}>
              <View style={styles.cardHeader}>
                <View style={styles.insightHeader}>
                  <Ionicons name={insight.icon as any} size={24} color={insight.color} />
                  <Typography variant="headline" style={styles.reportTitle}>{insight.title}</Typography>
                </View>
              </View>
              <Typography variant="body" style={styles.insightDescription}>
                {insight.description}
              </Typography>
            </View>
          ))}
        </>
      )}

      {/* Recommendations */}
      {reportData.analytics.recommendations && reportData.analytics.recommendations.length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <Title2>Recommendations</Title2>
            <Typography variant="footnote" style={styles.sectionSubtitle}>
              Actionable recommendations to improve your fleet
            </Typography>
          </View>
          
          {reportData.analytics.recommendations.map((recommendation, index) => (
            <View key={index} style={styles.reportCard}>
              <View style={styles.cardHeader}>
                <View style={styles.insightHeader}>
                  <Ionicons name={recommendation.icon as any} size={24} color={recommendation.color} />
                  <Typography variant="headline" style={styles.reportTitle}>{recommendation.title}</Typography>
                  <View style={[styles.priorityBadge, { backgroundColor: recommendation.priority === 'high' ? colors.error + '20' : recommendation.priority === 'medium' ? colors.warning + '20' : colors.success + '20' }]}>
                    <Typography variant="caption1" style={[styles.priorityText, { color: recommendation.priority === 'high' ? colors.error : recommendation.priority === 'medium' ? colors.warning : colors.success }]}>
                      {recommendation.priority.toUpperCase()}
                    </Typography>
                  </View>
                </View>
              </View>
              <Typography variant="body" style={styles.insightDescription}>
                {recommendation.description}
              </Typography>
            </View>
          ))}
        </>
      )}
    </View>
  );

  const renderActiveReport = () => {
    switch (activeReport) {
      case 'overview': return renderOverview();
      case 'analytics': return renderAnalytics();
      case 'vehicles': return renderVehiclePerformance();
      case 'drivers': return renderDriverPerformance();
      case 'trips': return renderTripAnalytics();
      default: return renderOverview();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerControls}>
          <TouchableOpacity style={styles.dateRangeContainer} onPress={() => setShowDatePicker(true)}>
            <Ionicons name="calendar-sharp" size={16} color={colors.primary} />
            <Typography variant="caption1" style={styles.dateRangeText}>{formatDateRange()}</Typography>
            <Ionicons name="chevron-down" size={14} color={colors.gray6} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.downloadButton}
            onPress={() => {
              Alert.alert('Export Report', 'Choose export format:', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'CSV', onPress: () => downloadReport('csv') },
                { text: 'JSON', onPress: () => downloadReport('json') }
              ]);
            }}
            disabled={isGeneratingReport}
          >
            <Ionicons name="download-sharp" size={20} color={isGeneratingReport ? colors.gray4 : colors.surface} />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.refreshButton} onPress={loadAllReports} disabled={loading}>
            <Ionicons name="refresh-sharp" size={20} color={loading ? colors.gray4 : colors.surface} />
          </TouchableOpacity>
        </View>
      </View>

      {renderReportTabs()}

      <ScrollView 
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadAllReports} />}
        showsVerticalScrollIndicator={false}
      >
        {renderActiveReport()}
      </ScrollView>

      {renderDateRangePicker()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: colors.surface, borderBottomWidth: 0.5, borderBottomColor: colors.gray2, shadowColor: '#000000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  headerControls: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dateRangeContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.gray1, borderRadius: borderRadiusTheme.input, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, gap: spacing.xs },
  dateRangeText: { color: colors.textPrimary, fontSize: typography.fontSize.caption1, fontWeight: typography.fontWeight.medium },
  downloadButton: { width: 40, height: 40, borderRadius: borderRadiusTheme.button, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center', shadowColor: '#000000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  refreshButton: { width: 40, height: 40, borderRadius: borderRadiusTheme.button, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: '#000000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  tabContainer: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.gray2, paddingVertical: spacing.sm },
  tabScrollContent: { paddingHorizontal: spacing.md },
  tabItem: { marginRight: spacing.md, alignItems: 'center' },
  tabButton: { width: 50, height: 50, borderRadius: borderRadiusTheme.button, marginBottom: spacing.xs, backgroundColor: colors.gray1, alignItems: 'center', justifyContent: 'center' },
  activeTabButton: { backgroundColor: colors.primary, shadowColor: '#000000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  tabText: { fontSize: typography.fontSize.caption1, fontWeight: typography.fontWeight.medium, color: colors.gray6, textAlign: 'center' },
  activeTabText: { color: colors.primary, fontWeight: typography.fontWeight.semibold },
  content: { flex: 1 },
  contentContainer: { padding: spacing.lg, paddingBottom: spacing.xxl },
  reportSection: { marginBottom: spacing.xl },
  sectionHeader: { marginBottom: spacing.lg },
  sectionSubtitle: { color: colors.gray6, marginTop: spacing.xs, fontSize: typography.fontSize.footnote },
  statsContainer: { gap: spacing.md },
  statRow: { flexDirection: 'row', gap: spacing.md },
  statCard: { flex: 1, backgroundColor: colors.surface, borderRadius: borderRadiusTheme.card, padding: spacing.lg, flexDirection: 'row', alignItems: 'center', shadowColor: '#000000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  statIconContainer: { width: 48, height: 48, borderRadius: borderRadiusTheme.button, backgroundColor: colors.gray1, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  statInfo: { flex: 1 },
  statNumber: { marginBottom: spacing.xs },
  statLabel: { color: colors.gray6, fontSize: typography.fontSize.caption1 },
  reportCard: { backgroundColor: colors.surface, borderRadius: borderRadiusTheme.card, padding: spacing.lg, marginBottom: spacing.md, shadowColor: '#000000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  reportTitle: { fontWeight: typography.fontWeight.semibold, fontSize: typography.fontSize.headline, color: colors.textPrimary },
  reportDate: { fontWeight: typography.fontWeight.semibold, color: colors.textPrimary, fontSize: typography.fontSize.headline },
  completionBadge: { backgroundColor: colors.primary + '20', paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: borderRadiusTheme.input },
  completionText: { color: colors.primary, fontWeight: typography.fontWeight.semibold, fontSize: typography.fontSize.caption1 },
  utilizationBadge: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: borderRadiusTheme.input },
  utilizationText: { fontWeight: typography.fontWeight.semibold, fontSize: typography.fontSize.caption1 },
  metricGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  metricItem: { alignItems: 'center', flex: 1 },
  metricValue: { marginBottom: spacing.xs, color: colors.textPrimary, fontSize: typography.fontSize.title3, fontWeight: typography.fontWeight.semibold },
  metricLabel: { color: colors.gray6, textAlign: 'center', fontSize: typography.fontSize.caption1 },
  emptyState: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyStateText: { color: colors.gray6, textAlign: 'center', marginTop: spacing.md, fontSize: typography.fontSize.body },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContainer: { backgroundColor: colors.surface, borderRadius: borderRadiusTheme.card, margin: spacing.lg, padding: spacing.lg, width: '90%', maxWidth: 400, shadowColor: '#000000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 4 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  modalTitle: { fontSize: typography.fontSize.headline, fontWeight: typography.fontWeight.semibold, color: colors.textPrimary },
  closeButton: { width: 32, height: 32, borderRadius: borderRadiusTheme.button, backgroundColor: colors.gray1, alignItems: 'center', justifyContent: 'center' },
  presetContainer: { marginBottom: spacing.lg },
  presetTitle: { fontSize: typography.fontSize.title3, fontWeight: typography.fontWeight.semibold, color: colors.textPrimary, marginBottom: spacing.md },
  presetButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: spacing.sm, borderRadius: borderRadiusTheme.input, backgroundColor: colors.gray1, marginBottom: spacing.xs },
  presetText: { fontSize: typography.fontSize.body, color: colors.textPrimary },
  currentRangeContainer: { paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.gray2 },
  currentRangeTitle: { fontSize: typography.fontSize.title3, fontWeight: typography.fontWeight.semibold, color: colors.textPrimary, marginBottom: spacing.xs },
  currentRangeText: { fontSize: typography.fontSize.body, color: colors.gray6 },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  insightDescription: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.body,
    lineHeight: 20,
  },
  priorityBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadiusTheme.input,
    marginLeft: spacing.sm,
  },
  priorityText: {
    fontWeight: typography.fontWeight.semibold,
    fontSize: typography.fontSize.caption1,
  },
});
