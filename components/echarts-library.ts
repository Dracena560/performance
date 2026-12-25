import {init,use} from 'echarts/core';
import {LineChart,BarChart,HeatmapChart,ScatterChart,RadarChart} from 'echarts/charts';
import {GridComponent,TooltipComponent,MarkLineComponent,CalendarComponent,VisualMapComponent,DatasetComponent,RadarComponent} from 'echarts/components';
import {SVGRenderer} from 'echarts/renderers';
use([LineChart,BarChart,HeatmapChart,ScatterChart,RadarChart,GridComponent,TooltipComponent,MarkLineComponent,CalendarComponent,VisualMapComponent,DatasetComponent,RadarComponent,SVGRenderer]);
export {init};
