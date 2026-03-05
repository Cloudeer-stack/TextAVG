import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameDataService } from './services/game-data.service';
import { NodeEditorComponent } from './components/node-editor/node-editor.component';
import { DatabaseComponent } from './components/database/database.component';
import { PreviewComponent } from './components/preview/preview.component';
import { NodeGraphComponent } from './components/node-graph/node-graph.component';

type AppMode = 'launcher' | 'studio' | 'player';
type StudioViewMode = 'editor' | 'graph' | 'database' | 'preview';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, NodeEditorComponent, DatabaseComponent, PreviewComponent, NodeGraphComponent],
  template: `
<div class="h-screen w-screen bg-slate-50 text-slate-800 overflow-hidden font-sans">
  
  <!-- MODE 1: LAUNCHER (Start Screen) -->
  @if (appMode() === 'launcher') {
    <div class="h-full w-full flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
       <div class="max-w-4xl w-full p-8">
          
          <div class="text-center mb-16">
            <!-- Added py-2 and leading-normal to prevent clipping of the gradient text -->
            <h1 class="text-6xl font-black tracking-tight mb-4 text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400 py-2 leading-normal">TextAVG Engine</h1>
            <p class="text-xl text-slate-400">可视化文字冒险游戏编辑器 & 播放器</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
             
             <!-- Card: Editor -->
             <div class="bg-white/5 border border-white/10 rounded-2xl p-8 hover:bg-white/10 transition-all group flex flex-col items-center text-center">
                <div class="w-16 h-16 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-3xl mb-6 group-hover:scale-110 transition-transform">✎</div>
                <h2 class="text-2xl font-bold mb-2">我是创作者</h2>
                <p class="text-sm text-slate-400 mb-8 h-10">创建新的互动故事，编辑节点、变量与逻辑。</p>
                
                <div class="flex flex-col gap-3 w-full">
                  <button (click)="appMode.set('studio')" class="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-500 font-bold transition-colors">
                    创建新项目
                  </button>
                  <button (click)="projectInput.click()" class="w-full py-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-medium transition-colors">
                    加载工程文件 (.json)
                  </button>
                  <input #projectInput type="file" class="hidden" accept=".json" (change)="onLoadProject($event)">
                </div>
             </div>

             <!-- Card: Player -->
             <div class="bg-white/5 border border-white/10 rounded-2xl p-8 hover:bg-white/10 transition-all group flex flex-col items-center text-center">
                <div class="w-16 h-16 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center text-3xl mb-6 group-hover:scale-110 transition-transform">▶</div>
                <h2 class="text-2xl font-bold mb-2">我是玩家</h2>
                <p class="text-sm text-slate-400 mb-8 h-10">直接加载游戏文件，享受全屏沉浸式体验。</p>
                
                <div class="flex flex-col gap-3 w-full">
                  <button (click)="gameInput.click()" class="w-full py-3 rounded-lg bg-green-600 hover:bg-green-500 font-bold transition-colors shadow-lg shadow-green-900/20">
                    载入游戏文件 (.json)
                  </button>
                  <input #gameInput type="file" class="hidden" accept=".json" (change)="onLoadGame($event)">
                  <p class="text-xs text-slate-500 mt-2">支持由本编辑器导出的发布版文件</p>
                </div>
             </div>

          </div>
          
          <div class="mt-16 text-center text-slate-600 text-xs">
             v1.0.0 &copy; 2024 TextAVG Engine. Runs in browser.
          </div>
       </div>
    </div>
  }

  <!-- MODE 2: STUDIO (The Editor) -->
  @if (appMode() === 'studio') {
    <div class="flex h-full w-full">
      <!-- Left Sidebar: Node List (Only visible in Editor mode) -->
      <aside class="w-64 flex flex-col border-r border-slate-200 bg-white" *ngIf="studioViewMode() === 'editor'">
        <div class="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-3">
          <button (click)="appMode.set('launcher')" class="text-slate-400 hover:text-slate-700" title="返回首页">
             <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clip-rule="evenodd" /></svg>
          </button>
          <div>
            <h1 class="font-bold text-lg text-blue-600 leading-tight">TextAVG</h1>
            <p class="text-[10px] text-slate-400">{{gameData.project().title}}</p>
          </div>
        </div>
        
        <!-- Action Bar -->
        <div class="p-2 grid grid-cols-2 gap-2 border-b border-slate-200">
          <button (click)="gameData.addNode()" class="bg-blue-50 text-blue-600 py-1.5 px-2 rounded text-xs hover:bg-blue-100 font-bold transition-colors">
            + 新增节点
          </button>
          <button class="bg-slate-100 text-slate-600 py-1.5 px-2 rounded text-xs hover:bg-slate-200 transition-colors" (click)="importInput.click()">
            导入工程
          </button>
          <input #importInput type="file" (change)="onImportFile($event)" class="hidden" accept=".json">
          
          <button class="bg-slate-100 text-slate-600 py-1.5 px-2 rounded text-xs hover:bg-slate-200 transition-colors" (click)="gameData.exportProject()">
            保存工程
          </button>
          <button class="bg-purple-100 text-purple-700 py-1.5 px-2 rounded text-xs hover:bg-purple-200 font-bold transition-colors" (click)="gameData.exportPublishFile()" title="导出供朋友游玩的文件">
            发布游戏
          </button>
        </div>

        <!-- Node List -->
        <div class="flex-1 overflow-y-auto">
          <div class="p-2 space-y-1">
            @for (node of gameData.project().nodes; track node.id) {
              <button 
                (click)="selectNode(node.id)"
                [class.bg-blue-50]="gameData.selectedNodeId() === node.id"
                [class.border-blue-200]="gameData.selectedNodeId() === node.id"
                [class.border-transparent]="gameData.selectedNodeId() !== node.id"
                class="w-full text-left p-3 rounded-lg border hover:bg-slate-50 group relative transition-all">
                
                <div class="flex justify-between items-start mb-1">
                  <span class="font-medium text-sm truncate w-32" [class.text-blue-700]="gameData.selectedNodeId() === node.id">{{node.title}}</span>
                  <span class="text-[10px] text-slate-400 font-mono">{{node.id}}</span>
                </div>
                <p class="text-xs text-slate-400 truncate">{{node.text || '(无文本)'}}</p>
                
                @if (node.type === 'ending') {
                   <span class="absolute top-1 right-1 w-2 h-2 rounded-full bg-yellow-400 shadow-sm" title="Ending Node"></span>
                }
                
                @if (node.id === gameData.project().startNodeId) {
                   <span class="absolute top-1 right-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-700 border border-green-200">START</span>
                }

                @if (node.id !== gameData.project().startNodeId) {
                  <button (click)="gameData.deleteNode(node.id); $event.stopPropagation()" class="absolute bottom-2 right-2 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" /></svg>
                  </button>
                }
              </button>
            }
          </div>
        </div>
      </aside>

      <!-- Main Studio Content -->
      <main class="flex-1 flex flex-col h-full overflow-hidden">
        
        <!-- Top Navigation Tabs (Studio Mode) -->
        <header class="h-14 border-b border-slate-200 bg-white flex items-center justify-between px-4 shrink-0 z-20 shadow-sm">
          
          <div class="flex items-center gap-4">
            <!-- Back Button (When not in editor mode, acts as nav) -->
            @if (studioViewMode() !== 'editor') {
               <button (click)="appMode.set('launcher')" class="text-slate-400 hover:text-slate-700 flex items-center gap-1" title="返回首页">
                 <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clip-rule="evenodd" /></svg>
                 <span class="text-xs font-bold uppercase hidden md:inline">Home</span>
               </button>
            }

            <!-- View Tabs -->
            <div class="flex bg-slate-100 p-1 rounded-lg">
               <button 
                 (click)="studioViewMode.set('editor')" 
                 [class.bg-white]="studioViewMode() === 'editor'"
                 [class.text-blue-700]="studioViewMode() === 'editor'"
                 [class.shadow-sm]="studioViewMode() === 'editor'"
                 class="px-4 py-1.5 rounded-md text-sm font-medium text-slate-500 transition-all">
                 剧情编辑
               </button>
               <button 
                 (click)="studioViewMode.set('graph')" 
                 [class.bg-white]="studioViewMode() === 'graph'"
                 [class.text-blue-700]="studioViewMode() === 'graph'"
                 [class.shadow-sm]="studioViewMode() === 'graph'"
                 class="px-4 py-1.5 rounded-md text-sm font-medium text-slate-500 transition-all flex items-center gap-1">
                 <span>🔗</span> 流程图
               </button>
               <button 
                 (click)="studioViewMode.set('database')" 
                 [class.bg-white]="studioViewMode() === 'database'"
                 [class.text-blue-700]="studioViewMode() === 'database'"
                 [class.shadow-sm]="studioViewMode() === 'database'"
                 class="px-4 py-1.5 rounded-md text-sm font-medium text-slate-500 transition-all">
                 数据库
               </button>
            </div>
          </div>

          <button 
            (click)="studioViewMode.set('preview')" 
            class="bg-green-600 text-white px-5 py-2 rounded-full text-sm font-bold shadow-md hover:bg-green-700 flex items-center gap-2 transition-all hover:scale-105">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clip-rule="evenodd" /></svg>
            调试预览
          </button>
        </header>

        <!-- View Content -->
        <div class="flex-1 overflow-hidden relative">
          @if (studioViewMode() === 'editor') {
            <app-node-editor class="h-full w-full block"></app-node-editor>
          }
          
          @if (studioViewMode() === 'graph') {
            <app-node-graph (requestEdit)="switchToEditor($event)" class="h-full w-full block"></app-node-graph>
          }
          
          @if (studioViewMode() === 'database') {
            <app-database class="h-full w-full block"></app-database>
          }

          @if (studioViewMode() === 'preview') {
            <div class="absolute inset-0 z-50 bg-slate-900">
               <button (click)="studioViewMode.set('editor')" class="absolute top-4 left-4 z-50 text-white bg-white/10 px-3 py-1 rounded hover:bg-white/20 backdrop-blur-md border border-white/20 shadow-sm text-sm">
                 ← 返回编辑器
               </button>
               <app-preview class="h-full w-full block"></app-preview>
            </div>
          }
        </div>

      </main>
    </div>
  }

  <!-- MODE 3: PLAYER (Standalone Play) -->
  @if (appMode() === 'player') {
    <div class="relative h-full w-full bg-black">
       <!-- Clean Player View, no Editor chrome -->
       <button (click)="appMode.set('launcher')" class="absolute top-4 left-4 z-50 text-white/30 hover:text-white/80 bg-black/20 hover:bg-black/60 px-2 py-1 rounded text-xs transition-colors">
          退出游戏
       </button>
       <app-preview class="h-full w-full block"></app-preview>
    </div>
  }

</div>
`
})
export class AppComponent {
  gameData = inject(GameDataService);
  
  // High level application state
  appMode = signal<AppMode>('launcher');
  
  // State specific to the Studio/Editor mode
  studioViewMode = signal<StudioViewMode>('editor');

  selectNode(id: string) {
    this.gameData.selectedNodeId.set(id);
  }

  // Triggered from Node Graph double-click
  switchToEditor(nodeId: string) {
    this.selectNode(nodeId);
    this.studioViewMode.set('editor');
  }

  // Triggered from Editor
  onImportFile(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.gameData.importProject(file);
    }
  }

  // Triggered from Launcher - Load for Editing
  onLoadProject(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.gameData.importProject(file).then(success => {
          if (success) {
              this.appMode.set('studio');
          }
      });
    }
  }

  // Triggered from Launcher - Load for Playing
  onLoadGame(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.gameData.importProject(file).then(success => {
          if (success) {
              this.appMode.set('player');
          }
      });
    }
  }
}