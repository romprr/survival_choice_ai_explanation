import * as tf from '@tensorflow/tfjs'
import * as Comlink from 'comlink'
console.log('[PREDICTION WORKER INIT]');

let model : tf.Sequential;
let carRow : number;

let data : number[][][];


function createModel(carRow : number) {
    model = tf.sequential();

    model.add(
        tf.layers.conv2d({
            inputShape: [carRow+1, 3, 1], // là carRow +1 car les données invclue la voituuuuuuure
            filters : 8,
            kernelSize : 3,
            activation: 'relu'
        })
    )
    model.add(tf.layers.flatten());
    model.add(tf.layers.dense({units: 16, activation: 'relu'}));
    model.add(tf.layers.dense({ units: 3, activation: 'softmax'}));

    model.compile({
        optimizer: tf.train.adam(0.01),
        loss: 'sparseCategoricalCrossentropy',
        metrics: [
        'accuracy',
        'precision',
        tf.metrics.recall
        ]
    })
}


const api = {
    async init(params : number) {
        createModel(params)
        carRow = params
        // console.log('LOADED')
    },

    async updateData(newData : number[][][]) {
        // console.log('[WORKER] updateData called');
        try {
            // console.log('UPDATED DATA')
            data = newData;
            //console.log(data)
        } catch {
            // console.log('UPDATE HAS AN ERROR')
        }
    },

    async updateModelWeights(newWeights : Float32Array[]) {
    // Create new tensors from the received ArrayBuffers
        let oldWeights = model.getWeights();
        const tensors = newWeights.map((arr, i) => {
        const shape = model.getWeights()[i].shape;
        return tf.tensor(arr, shape);
        });

        model.setWeights(tensors);
        
        // Clean up the newly created tensors
        tensors.forEach(tensor => tensor.dispose());

        // console.log(`WEIGHTS CHANGED : ${oldWeights != model.getWeights()}`)
        console.log('[PREDUICTION WORKER] Model weights updated');
    },

    async runLoop(callback: Comlink.Remote<(data: number) => void>) {
        // console.log('START LOADED')
        // console.log('AI IS RUNNING')
        if (data != undefined && data.length > 0) { // ça sert à rien de run l'ia si y'as pas de gameframes
            // let current_data = localStorage.getItem('AIgameFrames') ?? ''
            // let data : number[][][] = JSON.parse(current_data) 
            // console.log('AFTER IF')
            let current_state = [data[data.length-1]] // tableau actuel

            let usableX = current_state.map(board =>
                board.map(row =>
                    row.map(cell => [cell])
                )
            ); 

            let train_X = tf.tensor4d(usableX, [usableX.length, carRow+1, 3, 1])

            let prediction = model.predict(train_X)

            if (Array.isArray(prediction)) {
                prediction = prediction[0];
            }

            let movementTensor = prediction.argMax(-1);
            let movementArray = movementTensor.dataSync();
            let movement = movementArray[movementArray.length - 1] - 1;

            // console.log('Worker prediction:', movement);

            callback(movement);

            await new Promise(r => setTimeout(r, 500))
        }
        
    }
}

Comlink.expose(api);