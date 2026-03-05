import { Component, ElementRef, ViewChild, effect, inject, output, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameDataService } from '../../services/game-data.service';
import * as d3 from 'd3';

interface GraphNode {
  id: string;
  title: string;
  type: string;
  isStart: boolean;
  layer: number; // The horizontal column index
  indexInLayer: number; // The vertical row index within the layer
  x: number;
  y: number;
  width: number;
  height: number;
}

interface GraphLink {
  source: GraphNode;
  target: GraphNode;
  label: string;
}

@Component({
  selector: 'app-node-graph',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="w-full h-full relative bg-slate-50 overflow-hidden">
      <div #graphContainer class="w-full h-full cursor-grab active:cursor-grabbing touch-none"></div>
      
      <!-- Legend -->
      <div class="absolute bottom-4 left-4 bg-white/90 p-3 rounded-lg shadow border border-slate-200 text-xs text-slate-600 pointer-events-none select-none z-10">
         <div class="flex items-center gap-2 mb-1"><span class="w-3 h-3 rounded bg-green-100 border border-green-500"></span> 开始节点</div>
         <div class="flex items-center gap-2 mb-1"><span class="w-3 h-3 rounded bg-white border border-blue-500"></span> 普通剧情</div>
         <div class="flex items-center gap-2"><span class="w-3 h-3 rounded bg-yellow-50 border border-yellow-500"></span> 结局节点</div>
         <div class="mt-2 pt-2 border-t border-slate-200 text-[10px] text-slate-400">
            • 滚轮缩放/平移画布<br>• <strong>双击节点编辑</strong>
         </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      height: 100%;
    }
  `]
})
export class NodeGraphComponent implements AfterViewInit, OnDestroy {
  gameData = inject(GameDataService);
  requestEdit = output<string>();

  @ViewChild('graphContainer') container!: ElementRef<HTMLDivElement>;

  private resizeObserver: ResizeObserver | null = null;
  
  // Layout Constants
  private readonly NODE_WIDTH = 140;
  private readonly NODE_HEIGHT = 40;
  private readonly GAP_X = 220; // Horizontal space
  private readonly GAP_Y = 100;  // Vertical space (Increased for top labels)

  constructor() {
    effect(() => {
      // Trigger re-render when data changes
      const nodes = this.gameData.project().nodes;
      if (this.container && nodes.length > 0) {
        setTimeout(() => this.renderGraph(), 0);
      }
    });
  }

  ngAfterViewInit() {
    setTimeout(() => {
       this.renderGraph();
       this.initResizeObserver();
    }, 0);
  }

  ngOnDestroy() {
    if (this.resizeObserver) this.resizeObserver.disconnect();
  }

  initResizeObserver() {
    if (!this.container) return;
    this.resizeObserver = new ResizeObserver(() => {
       this.renderGraph(); 
    });
    this.resizeObserver.observe(this.container.nativeElement);
  }

  renderGraph() {
    if (!this.container) return;

    const element = this.container.nativeElement;
    const width = element.clientWidth;
    const height = element.clientHeight;

    if (width === 0 || height === 0) return;

    // Clear previous SVG
    d3.select(element).selectAll('*').remove();

    // --- 1. Data Processing & Layout Algorithm ---
    const rawNodes = this.gameData.project().nodes;
    const startNodeId = this.gameData.project().startNodeId;
    
    // Map raw nodes to graph nodes
    const nodeMap = new Map<string, GraphNode>();
    rawNodes.forEach(n => {
      nodeMap.set(n.id, {
        id: n.id,
        title: n.title,
        type: n.type,
        isStart: n.id === startNodeId,
        layer: -1,
        indexInLayer: -1,
        x: 0,
        y: 0,
        width: this.NODE_WIDTH,
        height: this.NODE_HEIGHT
      });
    });

    // Determine Layers using BFS (Shortest path from start)
    const queue: {id: string, layer: number}[] = [{id: startNodeId, layer: 0}];
    const visited = new Set<string>();
    
    // Track layers
    const layers: GraphNode[][] = [];

    // Helper to add to layer
    const addToLayer = (node: GraphNode, layerIdx: number) => {
        if (!layers[layerIdx]) layers[layerIdx] = [];
        node.layer = layerIdx;
        node.indexInLayer = layers[layerIdx].length;
        layers[layerIdx].push(node);
    };

    while (queue.length > 0) {
      const {id, layer} = queue.shift()!;
      if (visited.has(id)) continue;
      
      const node = nodeMap.get(id);
      if (!node) continue;

      visited.add(id);
      addToLayer(node, layer);

      // Find children
      const rawNode = rawNodes.find(n => n.id === id);
      if (rawNode) {
        // From Choices
        rawNode.choices?.forEach(c => {
          if (c.targetNodeId && !visited.has(c.targetNodeId)) {
             queue.push({id: c.targetNodeId, layer: layer + 1});
          }
        });
        // From Linear Next
        if (rawNode.nextNodeId && !visited.has(rawNode.nextNodeId)) {
           queue.push({id: rawNode.nextNodeId, layer: layer + 1});
        }
      }
    }

    // Handle Orphans (Nodes not connected to start)
    rawNodes.forEach(n => {
       if (!visited.has(n.id)) {
          const node = nodeMap.get(n.id)!;
          addToLayer(node, 0); 
       }
    });

    // Calculate Coordinates
    // Center the graph vertically based on the tallest layer
    const maxNodesInLayer = Math.max(...layers.map(l => l.length));
    const totalContentHeight = maxNodesInLayer * this.GAP_Y;
    
    layers.forEach((layerNodes, layerIndex) => {
       const layerHeight = layerNodes.length * this.GAP_Y;
       // Center this layer vertically relative to the total content
       const startY = (totalContentHeight - layerHeight) / 2 + 50; 
       
       layerNodes.forEach((node, idx) => {
          node.x = 50 + layerIndex * this.GAP_X;
          node.y = startY + idx * this.GAP_Y;
       });
    });

    // Generate Links
    const links: GraphLink[] = [];
    rawNodes.forEach(n => {
       const source = nodeMap.get(n.id)!;
       
       const addLink = (targetId: string, label: string) => {
          const target = nodeMap.get(targetId);
          if (target) {
             links.push({ source, target, label });
          }
       };

       if (n.choices && n.choices.length > 0) {
          n.choices.forEach(c => {
             if (c.targetNodeId) addLink(c.targetNodeId, c.text);
          });
       } else if (n.nextNodeId) {
          addLink(n.nextNodeId, '');
       }
    });

    // --- 2. Drawing with D3 ---

    const svg = d3.select(element)
      .append('svg')
      .attr('width', '100%')
      .attr('height', '100%')
      .attr('viewBox', [0, 0, width, height]);

    const g = svg.append('g');

    // Zoom
    const zoom = d3.zoom()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom as any)
       .call(zoom.transform as any, d3.zoomIdentity.translate(20, 20).scale(1));

    // Draw Links (Cubic Bezier)
    const linkGroup = g.append('g').selectAll('path')
      .data(links)
      .join('path')
      .attr('fill', 'none')
      .attr('stroke', '#cbd5e1')
      .attr('stroke-width', 2)
      .attr('d', (d: any) => {
          const srcX = d.source.x + d.source.width; // Right edge of source
          const srcY = d.source.y + d.source.height / 2; // Center Y of source
          const tgtX = d.target.x; // Left edge of target
          const tgtY = d.target.y + d.target.height / 2; // Center Y of target
          
          // If going backwards (loop), loop around
          if (tgtX < srcX) {
             const vOffset = 40;
             return `M${srcX},${srcY} 
                     C${srcX + 50},${srcY} ${srcX + 50},${srcY + vOffset} ${srcX},${srcY + vOffset}
                     L${tgtX},${srcY + vOffset}
                     C${tgtX - 50},${srcY + vOffset} ${tgtX - 50},${tgtY} ${tgtX},${tgtY}`;
          }

          // Standard forward curve
          return d3.linkHorizontal()
            .source(() => [srcX, srcY])
            .target(() => [tgtX, tgtY])
            (d);
      });

    // Link Labels (Positioned above Target Node)
    const linkLabelGroup = g.append('g').selectAll('g')
      .data(links)
      .join('g')
      .attr('transform', (d: any) => {
          // Position aligned to the top-left of the target node
          return `translate(${d.target.x}, ${d.target.y - 8})`;
      });

    linkLabelGroup.each(function(d: any) {
        if (!d.label) return;
        const el = d3.select(this);
        
        // Calculate text width approx
        const textWidth = d.label.length * 10; 
        
        // Label background (pill shape)
        el.append('rect')
          .attr('x', 0) 
          .attr('y', -14) 
          .attr('width', Math.max(textWidth + 10, 40)) 
          .attr('height', 18)
          .attr('rx', 4)
          .attr('fill', '#f1f5f9') // Slate-100
          .attr('stroke', '#cbd5e1') // Slate-300
          .attr('stroke-width', 1);
        
        // Label text
        el.append('text')
          .text(d.label)
          .attr('font-size', '10px')
          .attr('fill', '#475569') // Slate-600
          .attr('text-anchor', 'start')
          .attr('x', 5)
          .attr('y', -2);
    });


    // Draw Nodes
    const nodeGroup = g.append('g')
      .selectAll('g')
      .data(Array.from(nodeMap.values()))
      .join('g')
      .attr('transform', d => `translate(${d.x},${d.y})`)
      .attr('cursor', 'pointer')
      .on('dblclick', (event, d) => {
         event.stopPropagation();
         this.requestEdit.emit(d.id);
      })
      // Highlight links on hover
      .on('mouseenter', function(event, d) {
          d3.select(this).select('rect').attr('stroke-width', 2).attr('stroke', '#2563eb');
          // Highlight outgoing links
          linkGroup.filter((l: any) => l.source.id === d.id).attr('stroke', '#2563eb').attr('stroke-width', 2);
          // Highlight incoming links
          linkGroup.filter((l: any) => l.target.id === d.id).attr('stroke', '#2563eb').attr('stroke-width', 2);
      })
      .on('mouseleave', function(event, d) {
          d3.select(this).select('rect').attr('stroke-width', 1).attr('stroke', (n: any) => {
             if (n.isStart) return '#22c55e';
             if (n.type === 'ending') return '#eab308';
             return '#3b82f6';
          });
          linkGroup.attr('stroke', '#cbd5e1').attr('stroke-width', 2);
      });

    // Node Rect
    nodeGroup.append('rect')
      .attr('width', d => d.width)
      .attr('height', d => d.height)
      .attr('rx', 6)
      .attr('fill', d => {
         if (d.isStart) return '#f0fdf4'; // Green 50
         if (d.type === 'ending') return '#fefce8'; // Yellow 50
         return '#fff';
      })
      .attr('stroke', d => {
         if (d.isStart) return '#22c55e';
         if (d.type === 'ending') return '#eab308';
         return '#3b82f6'; // Blue
      })
      .attr('stroke-width', 1)
      .attr('class', 'shadow-sm transition-all');

    // Title
    nodeGroup.append('text')
      .text(d => d.title.length > 10 ? d.title.slice(0, 9) + '..' : d.title)
      .attr('x', 10)
      .attr('y', 18)
      .attr('font-size', '12px')
      .attr('font-weight', 'bold')
      .attr('fill', '#1e293b');
      
    // ID (Small)
    nodeGroup.append('text')
      .text(d => d.id)
      .attr('x', 10)
      .attr('y', 32)
      .attr('font-size', '9px')
      .attr('font-family', 'monospace')
      .attr('fill', '#94a3b8');

  }
}