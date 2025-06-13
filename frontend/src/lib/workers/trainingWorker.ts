import * as tf from '@tensorflow/tfjs'
import * as Comlink from 'comlink'
console.log('[TRAINING WORKER INIT]');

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





async function computeDataset(data : number[][][]) : Promise<[number[][][], number[], number[][][], number[]]> {
    
    let choices = [];
    let len = data[0].length -1
    for (let index = 1; index < data.length; index++) {
        if (data[index][len].indexOf(1) < data[index-1][len].indexOf(1) ) {
            choices.push(-1) // Mouvement à gauche
        } else if (data[index][len].indexOf(1) > data[index-1][len].indexOf(1) ) {
            choices.push(1) // Mouvement à droige
        } else {
            choices.push(0) // pas de mouvement
        }
    }

    data.pop()

    let cut_at = data.length*0.8

    let X_train = data.splice(0, cut_at)
    let y_train = choices.splice(0, cut_at)
    let X_test = data
    let y_test = choices

    // console.log(`X TRAIN LEN : ${X_train.length}`)
    // console.log(`Y TRAIN LEN : ${y_train.length}`)

    // console.log(`X TEST LEN : ${X_test.length}`)
    // console.log(`Y TEST LEN : ${y_test.length}`)

    return [X_train, y_train, X_test, y_test]
}

const api = {
    async init(params : number) {
        createModel(params)
        carRow = params
        // console.log('LOADED')
    },

    async trainModel(data : number[][][]) {

        console.log('[TRAINING WORKER] Training STARTED')
        
        let [X_train, y_train, X_test, y_test] = await computeDataset(data);

        let y_train_shifted = y_train.map(v => v+1)
        let y_test_shifted = y_test.map(v => v+1)

        let X_train_map = X_train.map(board =>
            board.map(row =>
                row.map(cell => [cell])
            )
        );

        let X_test_map = X_test.map(board =>
            board.map(row =>
                row.map(cell => [cell])
            )
        );

        let X = tf.tensor4d(X_train_map, [X_train.length, carRow+1, 3, 1])
        let y = tf.tensor1d(y_train_shifted, 'float32')

        let X_eval = tf.tensor4d(X_test_map, [X_test.length, carRow+1, 3, 1])
        let y_eval = tf.tensor1d(y_test_shifted, 'float32')




        // Your training logic here
        await model.fit(X, y, {
            epochs: 5,
            shuffle: true,
            //   callbacks: tf.callbacks.earlyStopping({ monitor: 'loss', patience: 5 }),
            callbacks: {
                onTrainEnd: async (logs) => {
                console.log("onTrainEnd" + JSON.stringify(logs))
                },
                onEpochEnd: async (epoch, logs) => {
                console.log("onEpochEnd" + epoch + JSON.stringify(logs))
                }
            }
            });


        // Extract the weights
        const weights = model.getWeights();
        const transferableWeights = weights.map(tensor => tensor.dataSync());
        
        // Clean up the tensors to free memory
        weights.forEach(tensor => tensor.dispose());

        console.log('[TRAINING WORKER] Training ENDED : returning')

        return Comlink.transfer(transferableWeights, transferableWeights.map(arr => arr.buffer));
  },
}

Comlink.expose(api);