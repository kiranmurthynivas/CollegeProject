import * as SMS from 'expo-sms';
import * as Location from 'expo-location';

class SOSService {
  constructor() {
    this.currentOTP = null;
    this.sosStartTime = null;
    this.sosContacts = [];
  }

  generateOTP() {
    // Generate a 6-digit OTP
    this.currentOTP = Math.floor(100000 + Math.random() * 900000).toString();
    return this.currentOTP;
  }

  verifyOTP(enteredOTP) {
    return this.currentOTP === enteredOTP;
  }

  async getCurrentLocation() {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      
      const { latitude, longitude } = location.coords;
      return {
        latitude,
        longitude,
        accuracy: location.coords.accuracy,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Failed to get current location:', error);
      return null;
    }
  }

  async getAddressFromCoords(latitude, longitude) {
    try {
      const reverseGeocode = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });
      
      if (reverseGeocode.length > 0) {
        const addr = reverseGeocode[0];
        return `${addr.street || ''} ${addr.city || ''} ${addr.region || ''} ${addr.country || ''}`.trim();
      }
      return `${latitude}, ${longitude}`;
    } catch (error) {
      console.error('Failed to get address:', error);
      return `${latitude}, ${longitude}`;
    }
  }

  async sendSOSMessage(contacts, userInfo = {}) {
    try {
      const location = await this.getCurrentLocation();
      const otp = this.generateOTP();
      
      let locationText = 'Location not available';
      let mapsLink = '';
      
      if (location) {
        const address = await this.getAddressFromCoords(location.latitude, location.longitude);
        locationText = address;
        mapsLink = `https://maps.google.com/?q=${location.latitude},${location.longitude}`;
      }

      const message = `🚨 EMERGENCY ALERT from ${userInfo.name || 'User'}\n\nI need help! My current location:\n${locationText}\n\nView on map: ${mapsLink}\n\nTo stop this alert, reply with: ${otp}\n\nTime: ${new Date().toLocaleString()}`;

      // Store contacts for tracking
      this.sosContacts = contacts;
      this.sosStartTime = new Date();

      // Send SMS to each contact
      const phoneNumbers = contacts.map(contact => contact.phone);
      
      const isAvailable = await SMS.isAvailableAsync();
      if (!isAvailable) {
        console.log('SMS not available on this device');
        // For demo purposes, we'll simulate sending
        return { success: true, messageId: 'demo_' + Date.now() };
      }

      const result = await SMS.sendSMSAsync(phoneNumbers, message);
      
      return {
        success: true,
        messageId: result.result,
        location,
        otp,
        contacts: phoneNumbers,
      };
    } catch (error) {
      console.error('Failed to send SOS message:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  getSOSStatus() {
    return {
      isActive: !!this.currentOTP,
      otp: this.currentOTP,
      startTime: this.sosStartTime,
      contacts: this.sosContacts,
    };
  }

  stopSOS() {
    const duration = this.sosStartTime 
      ? Math.floor((new Date() - this.sosStartTime) / 1000) 
      : 0;
    
    this.currentOTP = null;
    this.sosStartTime = null;
    this.sosContacts = [];
    
    return duration;
  }

  // Mock emergency contacts for demo
  getEmergencyContacts() {
    return [
      { id: 1, name: 'Mom', phone: '+919876543210' },
      { id: 2, name: 'Dad', phone: '+919876543211' },
      { id: 3, name: 'Emergency Contact', phone: '+919876543212' },
    ];
  }
}

export default new SOSService();