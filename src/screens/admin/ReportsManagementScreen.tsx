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
import { testDatabaseConnection } from '../../utils/testDatabase';

interface ReportData {
  dailyTrips: any[];
  vehicleUtilization: any[];
  driverPerformance: any[];
  routePerformance: any[];
  operatorFleet: any[];
  passengerActivity: any[];
  realTimeStats: any;
  analytics: {
    trends: any;
    insights: any[];
    recommendations: any[];
    performanceMetrics: any;
  };
}

export default function ReportsManagementScreen() {
  const { user } = useAuth();
  const [activeReport, setActiveReport] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dateRange, setDateRange] = useState(30); // days
  const [selectedStartDate, setSelectedStartDate] = useState<Date>(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));
  const [selectedEndDate, setSelectedEndDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [reportGenerationProgress, setReportGenerationProgress] = useState(0);
  const [reportData, setReportData] = useState<ReportData>({
    dailyTrips: [],
    vehicleUtilization: [],
    driverPerformance: [],
    routePerformance: [],
    operatorFleet: [],
    passengerActivity: [],
    realTimeStats: {},
    analytics: {
      trends: {},
      insights: [],
      recommendations: [],
      performanceMetrics: {}
    }
  });

  // Preset date range options
  const dateRangePresets = [
    { label: 'Last 7 days', days: 7 },
    { label: 'Last 30 days', days: 30 },
    { label: 'Last 90 days', days: 90 },
    { label: 'This month', custom: 'this_month' },
    { label: 'Last month', custom: 'last_month' },
    { label: 'This year', custom: 'this_year' }
  ];

  useEffect(() => {
    // Test database connection first
    testDatabaseConnection().then((success) => {
      if (success) {
        console.log('✅ Database test passed, loading reports...');
        loadAllReports();
      } else {
        console.log('❌ Database test failed');
      }
    });
  }, [dateRange]);

  const loadAllReports = async () => {
    console.log('🔄 loadAllReports called');
    setLoading(true);
    try {
      await Promise.all([
        loadDailyTripsReport(),
        loadVehicleUtilizationReport(),
        loadDriverPerformanceReport(),
        loadRoutePerformanceReport(),
        loadOperatorFleetReport(),
        loadPassengerActivityReport(),
        loadRealTimeStats(),
        loadAnalytics()
      ]);
    } catch (error) {
      console.error('Error loading reports:', error);
      Alert.alert('Error', 'Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  const loadDailyTripsReport = async () => {
    try {
      console.log('🔄 Loading daily trips report...');
      const { data, error } = await supabase
        .from('trips')
        .select(`
          id,
          status,
          started_at,
          ended_at,
          onboard_passengers,
          created_at
        `)
        .gte('created_at', new Date(Date.now() - dateRange * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error loading daily trips:', error);
        return;
      }

      console.log('Daily trips data:', data);

      // Group by date
      const dailyData = data.reduce((acc: any, trip: any) => {
        const date = new Date(trip.created_at).toDateString();
        if (!acc[date]) {
          acc[date] = { date, totalTrips: 0, completedTrips: 0, avgDuration: 0, totalPassengers: 0 };
        }
        acc[date].totalTrips++;
        if (trip.status === 'completed') acc[date].completedTrips++;
        acc[date].totalPassengers += trip.onboard_passengers || 0;
        return acc;
      }, {});

      setReportData(prev => ({ ...prev, dailyTrips: Object.values(dailyData) }));
    } catch (error) {
      console.error('Error in loadDailyTripsReport:', error);
    }
  };

  const loadVehicleUtilizationReport = async () => {
    try {
      console.log('🔄 Loading vehicle utilization report...');
      const { data, error } = await supabase
        .from('vehicles')
        .select(`
          id,
          plate_number,
          capacity,
          status,
          body_number
        `)
        .eq('is_visible', true)
        .order('plate_number', { ascending: true });

      if (error) {
        console.error('Error loading vehicles:', error);
        return;
      }

      console.log('Vehicles data:', data);

      // Get trip data for each vehicle
      const utilizationData = await Promise.all(data.map(async (vehicle) => {
        const { data: trips, error: tripsError } = await supabase
          .from('trips')
          .select('id, onboard_passengers, created_at')
          .eq('vehicle_id', vehicle.id)
          .gte('created_at', new Date(Date.now() - dateRange * 24 * 60 * 60 * 1000).toISOString());

        if (tripsError) {
          console.error('Error loading trips for vehicle:', vehicle.plate_number, tripsError);
          return {
            plateNumber: vehicle.plate_number,
            capacity: vehicle.capacity,
            totalTrips: 0,
            avgPassengers: 0,
            utilizationPercentage: 0
          };
        }

        const totalTrips = trips?.length || 0;
        const avgPassengers = totalTrips > 0 
          ? trips.reduce((sum: number, trip: any) => sum + (trip.onboard_passengers || 0), 0) / totalTrips 
          : 0;
        const utilizationPercentage = vehicle.capacity > 0 ? (avgPassengers / vehicle.capacity) * 100 : 0;

        return {
          plateNumber: vehicle.plate_number,
          capacity: vehicle.capacity,
          totalTrips,
          avgPassengers: Math.round(avgPassengers),
          utilizationPercentage: Math.round(utilizationPercentage)
        };
      }));

      setReportData(prev => ({ ...prev, vehicleUtilization: utilizationData }));
    } catch (error) {
      console.error('Error in loadVehicleUtilizationReport:', error);
    }
  };

  const loadDriverPerformanceReport = async () => {
    try {
      console.log('🔄 Loading driver performance report...');
      const { data, error } = await supabase
        .from('users')
        .select(`
          id,
          full_name,
          email
        `)
        .eq('role', 'driver')
        .eq('is_visible', true)
        .order('full_name', { ascending: true });

      if (error) {
        console.error('Error loading drivers:', error);
        return;
      }

      console.log('Drivers data:', data);

      // Get trip data for each driver
      const performanceData = await Promise.all(data.map(async (driver) => {
        const { data: trips, error: tripsError } = await supabase
          .from('trips')
          .select('id, status, onboard_passengers, started_at, ended_at, created_at')
          .eq('driver_id', driver.id)
          .gte('created_at', new Date(Date.now() - dateRange * 24 * 60 * 60 * 1000).toISOString());

        if (tripsError) {
          console.error('Error loading trips for driver:', driver.full_name, tripsError);
          return {
            driverName: driver.full_name,
            totalTrips: 0,
            completedTrips: 0,
            completionRate: 0,
            avgPassengers: 0,
            avgDuration: 0
          };
        }

        const totalTrips = trips?.length || 0;
        const completedTrips = trips?.filter((trip: any) => trip.status === 'completed').length || 0;
        const avgPassengers = totalTrips > 0 
          ? trips.reduce((sum: number, trip: any) => sum + (trip.onboard_passengers || 0), 0) / totalTrips 
          : 0;
        const avgDuration = totalTrips > 0 
          ? trips.reduce((sum: number, trip: any) => {
              if (trip.started_at && trip.ended_at) {
                return sum + (new Date(trip.ended_at).getTime() - new Date(trip.started_at).getTime()) / (1000 * 60);
              }
              return sum;
            }, 0) / totalTrips 
          : 0;

        return {
          driverName: driver.full_name,
          totalTrips,
          completedTrips,
          completionRate: totalTrips > 0 ? Math.round((completedTrips / totalTrips) * 100) : 0,
          avgPassengers: Math.round(avgPassengers),
          avgDuration: Math.round(avgDuration)
        };
      }));

      setReportData(prev => ({ ...prev, driverPerformance: performanceData }));
    } catch (error) {
      console.error('Error in loadDriverPerformanceReport:', error);
    }
  };

  const loadRoutePerformanceReport = async () => {
    const { data, error } = await supabase
      .from('routes')
      .select(`
        id,
        route_code,
        origin,
        destination,
        is_active,
        trips:trips(id, onboard_passengers, started_at, ended_at)
      `)
      .gte('trips.created_at', new Date(Date.now() - dateRange * 24 * 60 * 60 * 1000).toISOString());

    if (error) throw error;

    const routeData = data.map(route => {
      const trips = route.trips || [];
      const totalTrips = trips.length;
      const avgPassengers = trips.reduce((sum: number, trip: any) => sum + (trip.onboard_passengers || 0), 0) / totalTrips || 0;
      const avgDuration = trips.reduce((sum: number, trip: any) => {
        if (trip.started_at && trip.ended_at) {
          return sum + (new Date(trip.ended_at).getTime() - new Date(trip.started_at).getTime()) / (1000 * 60);
        }
        return sum;
      }, 0) / totalTrips || 0;

      return {
        routeCode: route.route_code,
        origin: route.origin,
        destination: route.destination,
        isActive: route.is_active,
        totalTrips,
        avgPassengers: Math.round(avgPassengers),
        avgDuration: Math.round(avgDuration)
      };
    });

    setReportData(prev => ({ ...prev, routePerformance: routeData }));
  };

  const loadOperatorFleetReport = async () => {
    const { data, error } = await supabase
      .from('users')
      .select(`
        id,
        full_name,
        operator_vehicles:vehicles!vehicles_operator_id_fkey(id, plate_number, capacity),
        drivers:users!operator_id(id, full_name),
        trips:trips(id, onboard_passengers)
      `)
      .eq('role', 'operator')
      .gte('trips.created_at', new Date(Date.now() - dateRange * 24 * 60 * 60 * 1000).toISOString());

    if (error) throw error;

    const fleetData = data.map(operator => {
      const vehicles = operator.operator_vehicles || [];
      const drivers = operator.drivers || [];
      const trips = operator.trips || [];
      const avgPassengers = trips.reduce((sum: number, trip: any) => sum + (trip.onboard_passengers || 0), 0) / trips.length || 0;

      return {
        operatorName: operator.full_name,
        totalVehicles: vehicles.length,
        totalDrivers: drivers.length,
        totalTrips: trips.length,
        avgPassengersPerTrip: Math.round(avgPassengers)
      };
    });

    setReportData(prev => ({ ...prev, operatorFleet: fleetData }));
  };

  const loadPassengerActivityReport = async () => {
    const { data, error } = await supabase
      .from('passenger_trips')
      .select(`
        id,
        status,
        created_at,
        boarded_at,
        alighted_at
      `)
      .gte('created_at', new Date(Date.now() - dateRange * 24 * 60 * 60 * 1000).toISOString());

    if (error) throw error;

    // Group by date
    const dailyData = data.reduce((acc: any, trip: any) => {
      const date = new Date(trip.created_at).toDateString();
      if (!acc[date]) {
        acc[date] = { date, uniquePassengers: new Set(), totalBoardings: 0, completedTrips: 0 };
      }
      acc[date].uniquePassengers.add(trip.passenger_id);
      acc[date].totalBoardings++;
      if (trip.status === 'completed') acc[date].completedTrips++;
      return acc;
    }, {});

    const activityData = Object.values(dailyData).map((day: any) => ({
      date: day.date,
      uniquePassengers: day.uniquePassengers.size,
      totalBoardings: day.totalBoardings,
      completedTrips: day.completedTrips
    }));

    setReportData(prev => ({ ...prev, passengerActivity: activityData }));
  };

  const loadRealTimeStats = async () => {
    try {
      console.log('🔄 Loading real-time stats...');
      const [activeTrips, availableVehicles, activeDrivers] = await Promise.all([
        supabase.from('trips').select('id').eq('status', 'active'),
        supabase.from('vehicles').select('id').eq('status', 'available').eq('is_visible', true),
        supabase.from('trips').select('driver_id').eq('status', 'active')
      ]);

      if (activeTrips.error) console.error('Error loading active trips:', activeTrips.error);
      if (availableVehicles.error) console.error('Error loading available vehicles:', availableVehicles.error);
      if (activeDrivers.error) console.error('Error loading active drivers:', activeDrivers.error);

      const uniqueActiveDrivers = new Set(activeDrivers.data?.map(trip => trip.driver_id) || []);

      setReportData(prev => ({
        ...prev,
        realTimeStats: {
          activeTrips: activeTrips.data?.length || 0,
          availableVehicles: availableVehicles.data?.length || 0,
          activeDrivers: uniqueActiveDrivers.size
        }
      }));
    } catch (error) {
      console.error('Error in loadRealTimeStats:', error);
    }
  };

  const loadAnalytics = async () => {
    try {
      console.log('🔄 Loading analytics...');
      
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
      // Get trip data for trend analysis
      const { data: trips } = await supabase
        .from('trips')
        .select('created_at, status, onboard_passengers')
        .gte('created_at', new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString()) // Last 60 days for comparison
        .order('created_at', { ascending: true });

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
        passengerTrend: Math.round(tripTrend * 0.8), // Estimate passenger trend
        completionRateTrend: Math.round(tripTrend * 0.5), // Estimate completion trend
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
      // Insight 1: Peak hours analysis
      const { data: trips } = await supabase
        .from('trips')
        .select('created_at, onboard_passengers')
        .gte('created_at', selectedStartDate.toISOString());

      if (trips && trips.length > 0) {
        const hourlyData = trips.reduce((acc: any, trip: any) => {
          const hour = new Date(trip.created_at).getHours();
          if (!acc[hour]) acc[hour] = { trips: 0, passengers: 0 };
          acc[hour].trips++;
          acc[hour].passengers += trip.onboard_passengers || 0;
          return acc;
        }, {});

        const peakHour = Object.keys(hourlyData).reduce((a, b) => 
          hourlyData[a].trips > hourlyData[b].trips ? a : b
        );

        insights.push({
          type: 'peak_hours',
          title: 'Peak Usage Hours',
          description: `Most trips occur at ${peakHour}:00 with ${hourlyData[peakHour].trips} trips`,
          icon: 'time-sharp',
          color: colors.primary
        });
      }

      // Insight 2: Vehicle utilization
      const avgUtilization = reportData.vehicleUtilization.reduce((sum, v) => sum + v.utilizationPercentage, 0) / reportData.vehicleUtilization.length;
      if (avgUtilization > 0) {
        insights.push({
          type: 'utilization',
          title: 'Fleet Utilization',
          description: `Average vehicle utilization is ${Math.round(avgUtilization)}%`,
          icon: 'car-sharp',
          color: avgUtilization > 70 ? colors.success : avgUtilization > 50 ? colors.warning : colors.error
        });
      }

      // Insight 3: Driver performance
      const avgCompletion = reportData.driverPerformance.reduce((sum, d) => sum + d.completionRate, 0) / reportData.driverPerformance.length;
      if (avgCompletion > 0) {
        insights.push({
          type: 'performance',
          title: 'Driver Performance',
          description: `Average completion rate is ${Math.round(avgCompletion)}%`,
          icon: 'people-sharp',
          color: avgCompletion > 80 ? colors.success : avgCompletion > 60 ? colors.warning : colors.error
        });
      }

      // Insight 4: Route efficiency
      const activeRoutes = reportData.routePerformance.filter(r => r.isActive).length;
      const totalRoutes = reportData.routePerformance.length;
      if (totalRoutes > 0) {
        insights.push({
          type: 'routes',
          title: 'Route Management',
          description: `${activeRoutes}/${totalRoutes} routes are currently active`,
          icon: 'map-sharp',
          color: colors.systemPurple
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
      const lowUtilizationVehicles = reportData.vehicleUtilization.filter(v => v.utilizationPercentage < 50);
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

      // Recommendation 3: Route optimization
      const inactiveRoutes = reportData.routePerformance.filter(r => !r.isActive);
      if (inactiveRoutes.length > 0) {
        recommendations.push({
          type: 'route_activation',
          title: 'Activate Inactive Routes',
          description: `${inactiveRoutes.length} routes are inactive. Review and consider reactivating popular routes.`,
          priority: 'low',
          icon: 'map-outline',
          color: colors.systemBlue
        });
      }

      // Recommendation 4: Fleet expansion
      const avgUtilization = reportData.vehicleUtilization.reduce((sum, v) => sum + v.utilizationPercentage, 0) / reportData.vehicleUtilization.length;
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

    } catch (error) {
      console.error('Error generating recommendations:', error);
    }

    return recommendations;
  };

  const calculatePerformanceMetrics = async () => {
    try {
      const totalTrips = reportData.dailyTrips.reduce((sum, day) => sum + day.totalTrips, 0);
      const completedTrips = reportData.dailyTrips.reduce((sum, day) => sum + day.completedTrips, 0);
      const totalPassengers = reportData.dailyTrips.reduce((sum, day) => sum + day.totalPassengers, 0);
      
      const completionRate = totalTrips > 0 ? (completedTrips / totalTrips) * 100 : 0;
      const avgPassengersPerTrip = totalTrips > 0 ? totalPassengers / totalTrips : 0;
      
      const avgVehicleUtilization = reportData.vehicleUtilization.length > 0 
        ? reportData.vehicleUtilization.reduce((sum, v) => sum + v.utilizationPercentage, 0) / reportData.vehicleUtilization.length 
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

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAllReports();
    setRefreshing(false);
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
        case 'this_year':
          startDate = new Date(now.getFullYear(), 0, 1);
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

  const generateReportData = () => {
    const reportContent = {
      title: `Abang Ride-Sharing Report - ${formatDateRange()}`,
      generatedAt: new Date().toISOString(),
      dateRange: {
        start: selectedStartDate.toISOString(),
        end: selectedEndDate.toISOString(),
        days: dateRange
      },
      data: reportData
    };
    return reportContent;
  };

  const downloadReport = async (format: 'csv' | 'json') => {
    try {
      setIsGeneratingReport(true);
      setReportGenerationProgress(0);

      const reportData = generateReportData();
      const fileName = `abang-report-${new Date().toISOString().split('T')[0]}`;

      if (format === 'json') {
        const jsonContent = JSON.stringify(reportData, null, 2);
        await Share.share({
          message: `Abang Report - ${formatDateRange()}`,
          title: 'Abang Report',
          url: `data:application/json;base64,${btoa(jsonContent)}`
        });
      } else if (format === 'csv') {
        // Generate CSV content
        const csvContent = generateCSVContent(reportData);
        await Share.share({
          message: `Abang Report - ${formatDateRange()}`,
          title: 'Abang Report',
          url: `data:text/csv;base64,${btoa(csvContent)}`
        });
      }

      setReportGenerationProgress(100);
      Alert.alert('Success', 'Report generated and ready to share!');
    } catch (error) {
      console.error('Error generating report:', error);
      Alert.alert('Error', 'Failed to generate report. Please try again.');
    } finally {
      setIsGeneratingReport(false);
      setReportGenerationProgress(0);
    }
  };

  const generateCSVContent = (data: any) => {
    let csv = 'Report Type,Date,Value,Details\n';
    
    // Add daily trips data
    data.data.dailyTrips.forEach((trip: any) => {
      csv += `Daily Trips,${trip.date},${trip.totalTrips},Total: ${trip.totalTrips}, Completed: ${trip.completedTrips}, Passengers: ${trip.totalPassengers}\n`;
    });

    // Add vehicle utilization data
    data.data.vehicleUtilization.forEach((vehicle: any) => {
      csv += `Vehicle Utilization,${vehicle.plateNumber},${vehicle.utilizationPercentage}%,Capacity: ${vehicle.capacity}, Trips: ${vehicle.totalTrips}, Avg Passengers: ${vehicle.avgPassengers}\n`;
    });

    // Add driver performance data
    data.data.driverPerformance.forEach((driver: any) => {
      csv += `Driver Performance,${driver.driverName},${driver.completionRate}%,Total Trips: ${driver.totalTrips}, Completed: ${driver.completedTrips}, Avg Passengers: ${driver.avgPassengers}\n`;
    });

    return csv;
  };

  const openDatePicker = () => {
    setShowDatePicker(true);
  };

  const formatDateRange = () => {
    const startStr = selectedStartDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endStr = selectedEndDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${startStr} - ${endStr}`;
  };

  const renderDateRangePicker = () => {
    return (
      <Modal
        visible={showDatePicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowDatePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Typography variant="headline" style={styles.modalTitle}>
                Select Date Range
              </Typography>
              <TouchableOpacity
                onPress={() => setShowDatePicker(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={24} color={colors.gray6} />
              </TouchableOpacity>
            </View>

            <View style={styles.presetContainer}>
              <Typography variant="title3" style={styles.presetTitle}>
                Quick Presets
              </Typography>
              {dateRangePresets.map((preset, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.presetButton}
                  onPress={() => handleDateRangePreset(preset)}
                >
                  <Typography variant="body" style={styles.presetText}>
                    {preset.label}
                  </Typography>
                  <Ionicons name="chevron-forward" size={16} color={colors.gray6} />
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.currentRangeContainer}>
              <Typography variant="title3" style={styles.currentRangeTitle}>
                Current Range
              </Typography>
              <Typography variant="body" style={styles.currentRangeText}>
                {formatDateRange()} ({dateRange} days)
              </Typography>
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  const renderReportTabs = () => {
    const tabs = [
      { key: 'overview', label: 'Overview', icon: 'analytics-sharp' },
      { key: 'analytics', label: 'Analytics', icon: 'trending-up-sharp' },
      { key: 'trips', label: 'Daily Trips', icon: 'calendar-sharp' },
      { key: 'vehicles', label: 'Vehicles', icon: 'car-sharp' },
      { key: 'drivers', label: 'Drivers', icon: 'people-sharp' },
      { key: 'routes', label: 'Routes', icon: 'map-sharp' },
      { key: 'operators', label: 'Operators', icon: 'business-sharp' },
      { key: 'passengers', label: 'Passengers', icon: 'person-sharp' }
    ];

    return (
      <View style={styles.tabContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.tabScrollContent}
        >
          {tabs.map(tab => (
            <TouchableOpacity 
              key={tab.key} 
              style={styles.tabItem}
              onPress={() => setActiveReport(tab.key)}
            >
              <View style={[
                styles.tabButton,
                activeReport === tab.key && styles.activeTabButton
              ]}>
                <Ionicons 
                  name={tab.icon as any} 
                  size={20} 
                  color={activeReport === tab.key ? colors.surface : colors.gray6} 
                />
              </View>
              <Typography 
                variant="caption1" 
                style={StyleSheet.flatten([
                  styles.tabText,
                  activeReport === tab.key && styles.activeTabText
                ])}
              >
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
        <Title2>Real-Time Operations</Title2>
        <Typography variant="footnote" style={styles.sectionSubtitle}>
          Live system status
        </Typography>
      </View>
      
      <View style={styles.statsContainer}>
        <View style={styles.statRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="car-sharp" size={28} color={colors.primary} />
            </View>
            <View style={styles.statInfo}>
              <Title3 style={styles.statNumber}>{reportData.realTimeStats.activeTrips}</Title3>
              <Typography variant="caption1" style={styles.statLabel}>Active Trips</Typography>
            </View>
          </View>
          
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="car-outline" size={28} color={colors.success} />
            </View>
            <View style={styles.statInfo}>
              <Title3 style={styles.statNumber}>{reportData.realTimeStats.availableVehicles}</Title3>
              <Typography variant="caption1" style={styles.statLabel}>Available Vehicles</Typography>
            </View>
          </View>
        </View>
        
        <View style={styles.statRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="people-sharp" size={28} color={colors.warning} />
            </View>
            <View style={styles.statInfo}>
              <Title3 style={styles.statNumber}>{reportData.realTimeStats.activeDrivers}</Title3>
              <Typography variant="caption1" style={styles.statLabel}>Active Drivers</Typography>
            </View>
          </View>
          
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="time-sharp" size={28} color={colors.systemPurple} />
            </View>
            <View style={styles.statInfo}>
              <Title3 style={styles.statNumber}>{dateRange}</Title3>
              <Typography variant="caption1" style={styles.statLabel}>Days Analyzed</Typography>
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  const renderDailyTrips = () => (
    <View style={styles.reportSection}>
      <View style={styles.sectionHeader}>
        <Title2>Daily Trip Summary</Title2>
        <Typography variant="footnote" style={styles.sectionSubtitle}>
          Last {dateRange} days
        </Typography>
      </View>
      
      {reportData.dailyTrips.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="calendar-outline" size={48} color={colors.gray4} />
          <Typography variant="body" style={styles.emptyStateText}>
            No trip data available for the selected period
          </Typography>
        </View>
      ) : (
        reportData.dailyTrips.map((day: any, index) => (
          <View key={index} style={styles.reportCard}>
            <View style={styles.cardHeader}>
              <Typography variant="headline" style={styles.reportDate}>
                {new Date(day.date).toLocaleDateString('en-US', { 
                  weekday: 'short', 
                  month: 'short', 
                  day: 'numeric' 
                })}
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

  const renderVehicleUtilization = () => (
    <View style={styles.reportSection}>
      <View style={styles.sectionHeader}>
        <Title2>Vehicle Utilization</Title2>
        <Typography variant="footnote" style={styles.sectionSubtitle}>
          Fleet efficiency metrics
        </Typography>
      </View>
      
      {reportData.vehicleUtilization.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="car-outline" size={48} color={colors.gray4} />
          <Typography variant="body" style={styles.emptyStateText}>
            No vehicle data available
          </Typography>
        </View>
      ) : (
        reportData.vehicleUtilization.map((vehicle: any, index) => (
          <View key={index} style={styles.reportCard}>
            <View style={styles.cardHeader}>
              <Typography variant="headline" style={styles.reportTitle}>
                {vehicle.plateNumber}
              </Typography>
              <View style={[
                styles.utilizationBadge,
                { backgroundColor: vehicle.utilizationPercentage > 80 ? colors.success + '20' : 
                                   vehicle.utilizationPercentage > 60 ? colors.warning + '20' : 
                                   colors.error + '20' }
              ]}>
                <Typography 
                  variant="caption1" 
                  style={StyleSheet.flatten([
                    styles.utilizationText,
                    { color: vehicle.utilizationPercentage > 80 ? colors.success : 
                             vehicle.utilizationPercentage > 60 ? colors.warning : 
                             colors.error }
                  ])}
                >
                  {vehicle.utilizationPercentage}% utilized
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
        <Typography variant="footnote" style={styles.sectionSubtitle}>
          Individual driver metrics
        </Typography>
      </View>
      
      {reportData.driverPerformance.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="people-outline" size={48} color={colors.gray4} />
          <Typography variant="body" style={styles.emptyStateText}>
            No driver data available
          </Typography>
        </View>
      ) : (
        reportData.driverPerformance.map((driver: any, index) => (
          <View key={index} style={styles.reportCard}>
            <View style={styles.cardHeader}>
              <Typography variant="headline" style={styles.reportTitle}>
                {driver.driverName}
              </Typography>
              <View style={styles.completionBadge}>
                <Typography variant="caption1" style={styles.completionText}>
                  {driver.completionRate}% completion
                </Typography>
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

  const renderRoutePerformance = () => (
    <View style={styles.reportSection}>
      <View style={styles.sectionHeader}>
        <Title2>Route Performance</Title2>
        <Typography variant="footnote" style={styles.sectionSubtitle}>
          Route efficiency and usage
        </Typography>
      </View>
      
      {reportData.routePerformance.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="map-outline" size={48} color={colors.gray4} />
          <Typography variant="body" style={styles.emptyStateText}>
            No route data available
          </Typography>
        </View>
      ) : (
        reportData.routePerformance.map((route: any, index) => (
          <View key={index} style={styles.reportCard}>
            <View style={styles.cardHeader}>
              <Typography variant="headline" style={styles.reportTitle}>
                {route.routeCode}
              </Typography>
              <View style={[
                styles.utilizationBadge,
                { backgroundColor: route.isActive ? colors.success + '20' : colors.gray4 + '20' }
              ]}>
                <Typography 
                  variant="caption1" 
                  style={StyleSheet.flatten([
                    styles.utilizationText,
                    { color: route.isActive ? colors.success : colors.gray6 }
                  ])}
                >
                  {route.isActive ? 'Active' : 'Inactive'}
                </Typography>
              </View>
            </View>
            
            <Typography variant="footnote" style={styles.sectionSubtitle}>
              {route.origin} → {route.destination}
            </Typography>
            
            <View style={styles.metricGrid}>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{route.totalTrips}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Total Trips</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{route.avgPassengers}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Avg Passengers</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{route.avgDuration}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Avg Duration (min)</Typography>
              </View>
            </View>
          </View>
        ))
      )}
    </View>
  );

  const renderOperatorFleet = () => (
    <View style={styles.reportSection}>
      <View style={styles.sectionHeader}>
        <Title2>Operator Fleet</Title2>
        <Typography variant="footnote" style={styles.sectionSubtitle}>
          Fleet management overview
        </Typography>
      </View>
      
      {reportData.operatorFleet.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="business-outline" size={48} color={colors.gray4} />
          <Typography variant="body" style={styles.emptyStateText}>
            No operator data available
          </Typography>
        </View>
      ) : (
        reportData.operatorFleet.map((operator: any, index) => (
          <View key={index} style={styles.reportCard}>
            <View style={styles.cardHeader}>
              <Typography variant="headline" style={styles.reportTitle}>
                {operator.operatorName}
              </Typography>
            </View>
            
            <View style={styles.metricGrid}>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{operator.totalVehicles}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Vehicles</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{operator.totalDrivers}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Drivers</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{operator.totalTrips}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Total Trips</Typography>
              </View>
            </View>
          </View>
        ))
      )}
    </View>
  );

  const renderPassengerActivity = () => (
    <View style={styles.reportSection}>
      <View style={styles.sectionHeader}>
        <Title2>Passenger Activity</Title2>
        <Typography variant="footnote" style={styles.sectionSubtitle}>
          Daily passenger engagement
        </Typography>
      </View>
      
      {reportData.passengerActivity.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="person-outline" size={48} color={colors.gray4} />
          <Typography variant="body" style={styles.emptyStateText}>
            No passenger data available
          </Typography>
        </View>
      ) : (
        reportData.passengerActivity.map((day: any, index) => (
          <View key={index} style={styles.reportCard}>
            <View style={styles.cardHeader}>
              <Typography variant="headline" style={styles.reportDate}>
                {new Date(day.date).toLocaleDateString('en-US', { 
                  weekday: 'short', 
                  month: 'short', 
                  day: 'numeric' 
                })}
              </Typography>
            </View>
            
            <View style={styles.metricGrid}>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{day.uniquePassengers}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Unique Passengers</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{day.totalBoardings}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Total Boardings</Typography>
              </View>
              <View style={styles.metricItem}>
                <Typography variant="title3" style={styles.metricValue}>{day.completedTrips}</Typography>
                <Typography variant="caption1" style={styles.metricLabel}>Completed Trips</Typography>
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
          Key performance indicators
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
              Performance trends over time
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
              Automated insights from your data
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
              Actionable recommendations to improve performance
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
      case 'trips': return renderDailyTrips();
      case 'vehicles': return renderVehicleUtilization();
      case 'drivers': return renderDriverPerformance();
      case 'routes': return renderRoutePerformance();
      case 'operators': return renderOperatorFleet();
      case 'passengers': return renderPassengerActivity();
      default: return renderOverview();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerControls}>
          <TouchableOpacity
            style={styles.dateRangeContainer}
            onPress={openDatePicker}
          >
            <Ionicons name="calendar-sharp" size={16} color={colors.primary} />
            <Typography variant="caption1" style={styles.dateRangeText}>
              {formatDateRange()}
            </Typography>
            <Ionicons name="chevron-down" size={14} color={colors.gray6} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.downloadButton}
            onPress={() => {
              Alert.alert(
                'Export Report',
                'Choose export format:',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'CSV', onPress: () => downloadReport('csv') },
                  { text: 'JSON', onPress: () => downloadReport('json') }
                ]
              );
            }}
            disabled={isGeneratingReport}
          >
            <Ionicons 
              name="download-sharp" 
              size={20} 
              color={isGeneratingReport ? colors.gray4 : colors.surface} 
            />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={onRefresh}
            disabled={loading}
          >
            <Ionicons 
              name="refresh-sharp" 
              size={20} 
              color={loading ? colors.gray4 : colors.surface} 
            />
          </TouchableOpacity>
        </View>
      </View>

      {renderReportTabs()}

      <ScrollView 
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderActiveReport()}
      </ScrollView>

      {renderDateRangePicker()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  headerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dateRangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray1,
    borderRadius: borderRadiusTheme.input,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
  },
  dateRangeText: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
  },
  downloadButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadiusTheme.button,
    backgroundColor: colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadiusTheme.button,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  tabContainer: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray2,
    paddingVertical: spacing.sm,
  },
  tabScrollContent: {
    paddingHorizontal: spacing.md,
  },
  tabItem: {
    marginRight: spacing.md,
    alignItems: 'center',
  },
  tabButton: {
    width: 50,
    height: 50,
    borderRadius: borderRadiusTheme.button,
    marginBottom: spacing.xs,
    backgroundColor: colors.gray1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTabButton: {
    backgroundColor: colors.primary,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  tabContent: {
    alignItems: 'center',
  },
  tabText: {
    fontSize: typography.fontSize.caption1,
    fontWeight: typography.fontWeight.medium,
    color: colors.gray6,
    textAlign: 'center',
  },
  activeTabText: {
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  reportSection: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    marginBottom: spacing.lg,
  },
  sectionSubtitle: {
    color: colors.gray6,
    marginTop: spacing.xs,
    fontSize: typography.fontSize.footnote,
  },
  statsContainer: {
    gap: spacing.md,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadiusTheme.card,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadiusTheme.button,
    backgroundColor: colors.gray1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  statInfo: {
    flex: 1,
  },
  statNumber: {
    marginBottom: spacing.xs,
  },
  statLabel: {
    color: colors.gray6,
    fontSize: typography.fontSize.caption1,
  },
  reportCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadiusTheme.card,
    padding: spacing.lg,
    marginBottom: spacing.md,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  reportTitle: {
    fontWeight: typography.fontWeight.semibold,
    fontSize: typography.fontSize.headline,
    color: colors.textPrimary,
  },
  reportDate: {
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    fontSize: typography.fontSize.headline,
  },
  completionBadge: {
    backgroundColor: colors.primary + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadiusTheme.input,
  },
  completionText: {
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
    fontSize: typography.fontSize.caption1,
  },
  utilizationBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadiusTheme.input,
  },
  utilizationText: {
    fontWeight: typography.fontWeight.semibold,
    fontSize: typography.fontSize.caption1,
  },
  metricGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricValue: {
    marginBottom: spacing.xs,
    color: colors.textPrimary,
    fontSize: typography.fontSize.title3,
    fontWeight: typography.fontWeight.semibold,
  },
  metricLabel: {
    color: colors.gray6,
    textAlign: 'center',
    fontSize: typography.fontSize.caption1,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  emptyStateText: {
    color: colors.gray6,
    textAlign: 'center',
    marginTop: spacing.md,
    fontSize: typography.fontSize.body,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: colors.surface,
    borderRadius: borderRadiusTheme.card,
    margin: spacing.lg,
    padding: spacing.lg,
    width: '90%',
    maxWidth: 400,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: {
    fontSize: typography.fontSize.headline,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: borderRadiusTheme.button,
    backgroundColor: colors.gray1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetContainer: {
    marginBottom: spacing.lg,
  },
  presetTitle: {
    fontSize: typography.fontSize.title3,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  presetButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadiusTheme.input,
    backgroundColor: colors.gray1,
    marginBottom: spacing.xs,
  },
  presetText: {
    fontSize: typography.fontSize.body,
    color: colors.textPrimary,
  },
  currentRangeContainer: {
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.gray2,
  },
  currentRangeTitle: {
    fontSize: typography.fontSize.title3,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  currentRangeText: {
    fontSize: typography.fontSize.body,
    color: colors.gray6,
  },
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