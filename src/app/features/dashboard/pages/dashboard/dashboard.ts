import { Component } from '@angular/core';
import { FleetTracking } from '../fleet-tracking/fleet-tracking';

@Component({
  selector: 'app-dashboard',
  imports: [FleetTracking],
  templateUrl: './dashboard.html',
})
export class Dashboard {}
